// RF-CF-32, ADR-0048 §17: the files that go with a copy, after it, so the copy of the database never waits for them: to each Google Drive
// only the ones it does not have, while the time for it lasts; what is left goes with the next copy, changed or not. Then the ones no
// kept copy needs go to Drive's trash. Never two at once; what fails is kept with its reason and tried again.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { securityLimits } from "@shared/security/securityLimits";
import { openDatabase } from "@backend/db/dialect";
import { chosenFileKinds } from "@shared/backup/backupFileKinds";
import type { BackupSettingValues } from "@shared/backup/backupSettings";
import { filesNamed, fileSize } from "./copyFiles";
import type { CopyRun } from "./copyRun";
import { DriveError } from "./drive/driveError";
import { ensureFilesFolder, inParts, keepFile, type FilesFolder } from "./driveFiles";
import { keptCopies } from "./keptCopies";
import type { ReadyDrive } from "./openDrives";

// What a copy needs, read from its own snapshot while it is there; null: only the database goes.
export interface NeededFiles {
  names: string[];
  drives: readonly ReadyDrive[];
}

export const neededFiles = async (
  { file }: { file: string },
  drives: readonly ReadyDrive[],
  settings: BackupSettingValues,
): Promise<NeededFiles> => {
  const snapshot = openDatabase(file);
  try {
    return { names: await filesNamed(snapshot, chosenFileKinds(settings)), drives };
  } finally {
    await snapshot.destroy();
  }
};

const mimeTypes: Record<string, string> = { webp: "image/webp", csv: "text/csv" };
const mimeTypeOf = (name: string): string =>
  mimeTypes[name.slice(name.lastIndexOf(".") + 1)] ?? "application/octet-stream";

interface Sending extends FilesFolder {
  run: CopyRun;
  names: readonly string[];
  // When this copy started: it needs them now.
  at: string;
  deadline: number;
}

const markNeeded = async ({ db, slot, names, at }: Sending): Promise<void> => {
  for (const part of inParts(names))
    await db
      .updateTable("backup_drive_file")
      .set({ needed_until: at })
      .where("slot", "=", slot)
      .where("name", "in", part)
      .where("needed_until", "<", at)
      .execute();
};

const lackingIn = async ({ db, slot, names, run }: Sending): Promise<string[]> => {
  const there = await db.selectFrom("backup_drive_file").select("name").where("slot", "=", slot).execute();
  const known = new Set(there.map(({ name }) => name));
  const lacking: string[] = [];
  // One no longer on the server cannot go; a restore would leave its row without it (missingFiles).
  for (const name of names)
    if (!known.has(name) && (await fileSize(run.filesDir, name)) !== null) lacking.push(name);
  return lacking;
};

const sendOne = async (sending: Sending, folderId: string, name: string): Promise<void> => {
  const bytes = await readFile(join(sending.run.filesDir, name));
  const file = await sending.drive.upload({ folderId, name, mimeType: mimeTypeOf(name), bytes });
  await keepFile(sending, file, { from: sending.at, until: sending.at });
};

// No copy kept there is of the time it was needed, and this one does not need it. A few each time.
const trashedAtOnce = 200;

const trimFiles = async ({ db, slot, drive, at }: Sending): Promise<void> => {
  const kept = (await keptCopies(db)).filter((copy) => copy.slot === slot).map(({ startedAt }) => startedAt);
  const old = await db
    .selectFrom("backup_drive_file")
    .select(["name", "drive_file_id", "needed_from", "needed_until"])
    .where("slot", "=", slot)
    .where("needed_until", "<", at)
    .execute();
  const free = old.filter(
    ({ needed_from, needed_until }) => !kept.some((day) => day >= needed_from && day <= needed_until),
  );
  for (const { name, drive_file_id } of free.slice(0, trashedAtOnce)) {
    await drive.trash(drive_file_id);
    await db.deleteFrom("backup_drive_file").where("slot", "=", slot).where("name", "=", name).execute();
  }
};

interface FilesLeft {
  files_pending: number;
  files_reason: string | null;
}

const keepLeft = async ({ db, slot, at }: Sending, left: FilesLeft): Promise<void> => {
  await db
    .insertInto("backup_drive_space")
    .values({ slot, free_bytes: null, seen_at: at, ...left })
    .onConflict((conflict) => conflict.column("slot").doUpdateSet(left))
    .execute();
};

// Nothing chosen and nothing ever sent: no folder is made for it.
const isNothing = async ({ db, slot, names }: Sending): Promise<boolean> =>
  names.length === 0 &&
  (await db.selectFrom("backup_drive_file").select("name").where("slot", "=", slot).executeTakeFirst()) ===
    undefined;

// left: how many are still to go, kept up to date for whatever stops it.
const sendLacking = async (sending: Sending, left: { files: number }): Promise<void> => {
  const folderId = await ensureFilesFolder(sending, sending.at);
  await markNeeded(sending);
  const lacking = await lackingIn(sending);
  left.files = lacking.length;
  for (const name of lacking) {
    if (sending.run.clock().getTime() > sending.deadline) return;
    await sendOne(sending, folderId, name);
    left.files -= 1;
  }
  await trimFiles(sending);
};

const reasonOf = (error: unknown): string => {
  if (error instanceof DriveError) return error.reason;
  throw error;
};

const sendTo = async (sending: Sending): Promise<void> => {
  if (await isNothing(sending)) return keepLeft(sending, { files_pending: 0, files_reason: null });
  const left = { files: sending.names.length };
  const files_reason = await sendLacking(sending, left).then(() => null, reasonOf);
  await keepLeft(sending, { files_pending: left.files, files_reason });
};

let isSending = false;

export const sendFiles = async (run: CopyRun, { names, drives }: NeededFiles): Promise<void> => {
  if (isSending) return;
  isSending = true;
  const at = run.startedAt.toISOString();
  const deadline = run.clock().getTime() + securityLimits.backupFilesMinutes * 60_000;
  try {
    for (const { slot, drive } of drives)
      await sendTo({ db: run.db, slot, drive, target: run.target, run, names, at, deadline });
  } finally {
    isSending = false;
  }
};
