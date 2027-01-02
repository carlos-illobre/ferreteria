// RF-CF-32, ADR-0048 §17: the files the copies need (neededFiles), sent after each one, so the copy of the database never waits for them: to
// each Google Drive the ones it lacks, while its own time lasts; what is left goes with the next copy, changed or not.
// First the ones no kept copy needs go to Drive's trash. Never two at once: a copy made meanwhile only says what is left.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { securityLimits } from "@shared/security/securityLimits";
import { fileSize } from "./copyFiles";
import type { CopyRun } from "./copyRun";
import { DriveError } from "./drive/driveError";
import { fileRows, matchFolder, type FilesFolder } from "./driveFiles";
import { keptCopies } from "./keptCopies";
import type { ReadyDrive } from "./openDrives";

// Nobody opens them there: their name says what each is.
const mimeType = "application/octet-stream";

interface Sending extends FilesFolder {
  run: CopyRun;
  // Of this Drive alone.
  deadline: number;
}

const forgetFile = async ({ db, slot }: FilesFolder, name: string): Promise<void> => {
  await db.deleteFrom("backup_drive_file").where("slot", "=", slot).where("name", "=", name).execute();
};

// Gone since the folder was listed: there is nothing left to take out.
const isGone = (error: unknown): boolean => error instanceof DriveError && error.status === 404;

const trashFile = (sending: Sending, driveFileId: string): Promise<void> =>
  sending.drive.trash(driveFileId).catch((error: unknown) => {
    if (!isGone(error)) throw error;
  });

// A few each time.
const trashedAtOnce = 200;

// No copy kept there is of the time it was needed; what a copy made meanwhile needs is later than this one.
const trimFiles = async (sending: Sending): Promise<void> => {
  const { db, slot, run } = sending;
  const at = run.startedAt.toISOString();
  const kept = (await keptCopies(db)).filter((copy) => copy.slot === slot).map(({ startedAt }) => startedAt);
  const free = (await fileRows(db, slot)).filter(
    ({ needed_from, needed_until }) =>
      needed_until < at && !kept.some((day) => day >= needed_from && day <= needed_until),
  );
  for (const { name, drive_file_id } of free.slice(0, trashedAtOnce)) {
    if (drive_file_id !== null) await trashFile(sending, drive_file_id);
    await forgetFile(sending, name);
  }
};

// null: it is there, but it cannot be read.
const bytesOf = (path: string): Promise<Buffer | null> =>
  readFile(path).catch((error: unknown) => {
    console.error("A file of the copies could not be read:", error);
    return null;
  });

// Whether it was sent, or is no longer on the server to be.
const sendOne = async (sending: Sending, folderId: string, name: string): Promise<boolean> => {
  const { db, slot, drive, run } = sending;
  if ((await fileSize(run.filesDir, name)) === null) return forgetFile(sending, name).then(() => true);
  const bytes = await bytesOf(join(run.filesDir, name));
  if (!bytes) return false;
  const file = await drive.upload({ folderId, name, mimeType, bytes });
  await db
    .updateTable("backup_drive_file")
    .set({ drive_file_id: file.id, size_bytes: file.size })
    .where("slot", "=", slot)
    .where("name", "=", name)
    .execute();
  return true;
};

// Why some are left, when it is not for lack of time.
const sendLacking = async (sending: Sending): Promise<string | null> => {
  const { db, slot, run } = sending;
  const folderId = await matchFolder(sending, run.startedAt.toISOString());
  await trimFiles(sending);
  const lacking = (await fileRows(db, slot)).filter(({ drive_file_id }) => drive_file_id === null);
  let reason: string | null = null;
  for (const { name } of lacking) {
    if (run.clock().getTime() > sending.deadline) return reason;
    if (!(await sendOne(sending, folderId, name))) reason = "fileUnreadable";
  }
  return reason;
};

const reasonOf = (error: unknown): string => {
  if (error instanceof DriveError) return error.reason;
  throw error;
};

// How many it lacks is what is noted without being there.
const keepLeft = async (
  run: CopyRun,
  slot: number,
  files_reason: string | null | undefined,
): Promise<void> => {
  const rows = await fileRows(run.db, slot);
  const files_pending = rows.filter(({ drive_file_id }) => drive_file_id === null).length;
  const left = { files_pending, ...(files_reason !== undefined && { files_reason }) };
  const seen = { slot, free_bytes: null, arrived_at: null, seen_at: run.startedAt.toISOString() };
  await run.db
    .insertInto("backup_drive_space")
    .values({ files_reason: null, ...seen, ...left })
    .onConflict((conflict) => conflict.column("slot").doUpdateSet(left))
    .execute();
};

// Nothing needed nor ever sent: no folder is made for it.
const sendTo = async (sending: Sending): Promise<void> => {
  const isNothing = (await fileRows(sending.db, sending.slot)).length === 0;
  const reason = isNothing ? null : await sendLacking(sending).catch(reasonOf);
  await keepLeft(sending.run, sending.slot, reason);
};

let isSending = false;

const sendToEach = async (run: CopyRun, drives: readonly ReadyDrive[]): Promise<void> => {
  for (const { slot, drive } of drives) {
    const deadline = run.clock().getTime() + securityLimits.backupFilesMinutes * 60_000;
    await sendTo({ db: run.db, slot, drive, target: run.target, run, deadline });
  }
};

export const sendFiles = async (run: CopyRun, drives: readonly ReadyDrive[]): Promise<void> => {
  if (isSending) {
    for (const { slot } of drives) await keepLeft(run, slot, undefined);
    return;
  }
  isSending = true;
  await sendToEach(run, drives).finally(() => (isSending = false));
};
