// RF-CF-31, RF-CF-14, RF-CF-18, ADR-0048 §16: the copies' folder in each connected Google Drive, to take a copy from whichever
// answers: a Drive that fails is left for another, and only when none answers is its reason the answer. One cut by Google
// while another answers is left for the next copy to notice.
import type { BackupSettingValues } from "@shared/backup/backupSettings";
import { secretsDirOf } from "@backend/app/secretFiles";
import type { CopyContext } from "./copyRun";
import { restoreTargetOf } from "./copyTarget";
import type { DriveClient } from "./drive/driveClient";
import { DriveError } from "./drive/driveError";
import type { DriveFile } from "./drive/driveFile";
import { openDrive } from "./drive/openDrive";
import { filesFolderName } from "./driveFiles";
import { connectedSlots, driveRowOf, tokenNameOf, type DriveRow } from "./drives";

export interface OpenedFolder {
  slot: number;
  drive: DriveClient;
  files: DriveFile[];
  // Of the files that go with the copies (RF-CF-32); null: none ever went.
  filesFolderId: string | null;
}

export interface DriveFolders {
  slots: number[];
  // Where a test starts, so they take turns.
  startAt: number;
  // Every folder that answers, and the ones that do not with why.
  all(): Promise<{ opened: OpenedFolder[]; failed: { slot: number; error: DriveError }[] }>;
  // What `take` gives from the first place whose Drive answers.
  fromAny<P extends { slot: number }, Out>(
    places: readonly P[],
    take: (folder: OpenedFolder, place: P) => Promise<Out>,
  ): Promise<Out>;
}

const testsDone = async ({ db }: Pick<CopyContext, "db">): Promise<number> =>
  Number(
    (
      await db
        .selectFrom("backup_run")
        .select(({ fn }) => fn.countAll().as("tests"))
        .where("operation", "=", "test")
        .where("status", "!=", "running")
        .executeTakeFirstOrThrow()
    ).tests,
  );

// On a new server it is found by its name, as a copy finds it (driveFiles).
const filesFolderOf = async (
  drive: DriveClient,
  { row, context }: { row: DriveRow; context: CopyContext },
): Promise<string | null> => {
  const target = restoreTargetOf(context.env);
  if (row.filesFolderId || !target) return row.filesFolderId;
  return (await drive.foldersNamed(filesFolderName(target)))[0] ?? null;
};

const open = async (
  context: CopyContext,
  settings: BackupSettingValues,
  slot: number,
): Promise<OpenedFolder> => {
  const { google, env, filesDir, db } = context;
  const row = await driveRowOf(db, slot);
  if (!row?.folderId) throw new DriveError("notConnected");
  const secretsDir = secretsDirOf(filesDir);
  const drive = await openDrive({ ...google, settings, env, secretsDir, token: tokenNameOf(slot) });
  return {
    slot,
    drive,
    files: await drive.list(row.folderId),
    filesFolderId: await filesFolderOf(drive, { row, context }),
  };
};

// Only Drive's failures are left for another Drive; a fault of the application is not.
const driveErrorIn = (slot: number, error: unknown): DriveError => {
  if (!(error instanceof DriveError)) throw error;
  error.slot = slot;
  return error;
};

type FolderOf = (slot: number) => Promise<OpenedFolder>;

const openAll = async (slots: readonly number[], folderOf: FolderOf): ReturnType<DriveFolders["all"]> => {
  const opened: OpenedFolder[] = [];
  const failed: { slot: number; error: DriveError }[] = [];
  for (const slot of slots) {
    try {
      opened.push(await folderOf(slot));
    } catch (error) {
      failed.push({ slot, error: driveErrorIn(slot, error) });
    }
  }
  if (failed[0] && opened.length === 0) throw failed[0].error;
  return { opened, failed };
};

export const driveFolders = async (
  context: CopyContext,
  settings: BackupSettingValues,
): Promise<DriveFolders> => {
  const slots = await connectedSlots(context.filesDir);
  if (slots.length === 0) throw new DriveError("notConnected");
  const folders = new Map<number, Promise<OpenedFolder>>();
  const folderOf: FolderOf = (slot) => {
    const opening = folders.get(slot) ?? open(context, settings, slot);
    folders.set(slot, opening);
    return opening;
  };
  return {
    slots,
    startAt: slots[(await testsDone(context)) % slots.length] as number,
    all: () => openAll(slots, folderOf),
    fromAny: async (places, take) => {
      const errors: DriveError[] = [];
      for (const place of places) {
        try {
          return await take(await folderOf(place.slot), place);
        } catch (error) {
          errors.push(driveErrorIn(place.slot, error));
        }
      }
      // A copy is always in one at least (restoreCopies, testedCopies).
      throw errors[0] as DriveError;
    },
  };
};
