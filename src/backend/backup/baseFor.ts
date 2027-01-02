// RF-CF-34, ADR-0048 §18: whether the next copy may be an incremental one, and against which full one: with that chosen, only a frequent
// or a daily one; the last full one of no more than the days chosen, still on the server and, sound, in every Google Drive
// it goes to. Otherwise it is a full one; and if it is because the last full one is no longer right in a Drive, which.
import type { BackupSettingValues } from "@shared/backup/backupSettings";
import type { CopyRun } from "./copyRun";
import type { DriveFile } from "./drive/driveFile";
import { keptCopies } from "./keptCopies";
import { latestDate } from "./latestDate";
import { localBase } from "./localBase";
import type { ReadyDrive } from "./openDrives";

export interface Base {
  name: string;
  sha256: string;
  path: string;
  bytes: Buffer;
}

const dayMs = 86_400_000;

interface FullCopy {
  id: string;
  name: string;
  sha256: string;
  startedAt: string;
}

const fullCopies = (run: CopyRun) =>
  run.db
    .selectFrom("backup_run")
    .select(["id", "file_name as name", "sha256", "started_at as startedAt"])
    .where("operation", "=", "copy")
    .where("status", "=", "done")
    .where("base_name", "is", null)
    .where("sha256", "is not", null)
    .where("started_at", "<=", latestDate(run.startedAt))
    .orderBy("started_at", "desc")
    .$narrowType<FullCopy>();

const isAsSent = (file: DriveFile, { name, sha256 }: FullCopy): boolean =>
  file.name === name && (file.sha256Checksum ?? sha256) === sha256;

// Looked at in the Drive itself, not in what this server knows of it.
const isIn = async (run: CopyRun, { slot, drive, folder }: ReadyDrive, full: FullCopy): Promise<boolean> => {
  const kept = (await keptCopies(run.db)).find((copy) => copy.slot === slot && copy.id === full.id);
  if (!kept || !(await drive.isThere(kept.driveFileId, folder.folderId))) return false;
  return isAsSent(await drive.file(kept.driveFileId), full);
};

// The first Drive where that full copy is not as it was sent; null: it is in all of them.
const lackingIn = async (
  run: CopyRun,
  ready: readonly ReadyDrive[],
  full: FullCopy,
): Promise<number | null> => {
  for (const drive of ready) if (!(await isIn(run, drive, full))) return drive.slot;
  return null;
};

export interface BaseFound {
  base: Base | null;
  // The Drive where the full one the last copies need is gone or changed.
  lostIn: number | null;
  lostName: string | null;
}

const none: BaseFound = { base: null, lostIn: null, lostName: null };

const foundFor = async (run: CopyRun, ready: readonly ReadyDrive[], full: FullCopy): Promise<BaseFound> => {
  const lostIn = await lackingIn(run, ready, full);
  if (lostIn !== null) return { base: null, lostIn, lostName: full.name };
  const local = await localBase.read(run.filesDir, full.sha256);
  return local ? { ...none, base: { name: full.name, sha256: full.sha256, ...local } } : none;
};

// For a new copy.
export const baseFor = async (
  run: CopyRun,
  settings: BackupSettingValues,
  ready: readonly ReadyDrive[],
): Promise<BaseFound> => {
  const mayBe = settings.backupIncremental === 1 && ["frecuente", "diaria"].includes(run.kind);
  if (!mayBe) return none;
  const since = new Date(run.startedAt.getTime() - settings.backupFullEveryDays * dayMs).toISOString();
  const full = await fullCopies(run).where("started_at", ">", since).limit(1).executeTakeFirst();
  return full ? foundFor(run, ready, full) : none;
};

// The one an incremental copy already made needs (name), which a full one does not (null); not even known, it is as gone.
export const baseNamed = async (
  run: CopyRun,
  ready: readonly ReadyDrive[],
  name: string | null,
): Promise<BaseFound> => {
  if (name === null) return none;
  const full = await fullCopies(run).where("file_name", "=", name).limit(1).executeTakeFirst();
  if (full) return foundFor(run, ready, full);
  // There is at least one open, or there would be no copy.
  const [{ slot }] = ready as [ReadyDrive];
  return { base: null, lostIn: slot, lostName: name };
};
