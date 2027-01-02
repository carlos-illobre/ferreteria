// The copies' folder in Drive, when Drive is connected (ADR-0048 §2 capas 2 and 3, §3.4 and §3.5; RF-CF-11): the
// first time, <ambiente> in the root of Mi unidad with the description that says where to move it, and its mark with
// this install's installId (backup_drive, made once); reconnecting uses the saved folder while Drive shows it with its
// mark, and otherwise the one that account already has with that mark (a new server); it makes another only without any.
import type { Kysely } from "kysely";
import { forUpdate } from "@backend/db/dialect";
import type { Database } from "@backend/db/schema";
import { newId } from "@backend/app/newId";
import type { BackupConfig } from "./backupConfig";
import type { DriveClient } from "./drive/driveClient";
import { DriveError } from "./drive/driveError";
import { driveMark } from "./drive/driveMark";
import { changeDrive, driveRowOf, type DriveRow } from "./drives";

export interface DriveFolder {
  db: Kysely<Database>;
  drive: DriveClient;
  config: BackupConfig;
  now: Date;
  // Its place, and whose account it is; null: the owner's, in the first (ADR-0048 §16).
  slot: number;
  userId: string | null;
}

// The row of the first Drive; read with forUpdate so two connections never make two installIds.
const ownerRow = async (trx: Kysely<Database>, now: Date): Promise<void> => {
  const found = await forUpdate(trx.selectFrom("backup_drive").select("install_id"))
    .limit(1)
    .executeTakeFirst();
  if (found) return;
  const empty = { folder_id: null, connected_at: null, cut_at: null, files_folder_id: null };
  await trx
    .insertInto("backup_drive")
    .values({ install_id: newId(now), created_at: now.toISOString(), ...empty })
    .execute();
};

// The row of another Drive, its account's. The place of an account that is no longer connected starts again: nothing of
// that one is known any more, and its folder stays in its Drive.
const otherRow = async (trx: Kysely<Database>, slot: number, { userId, now }: NewDrive): Promise<void> => {
  const found = await forUpdate(
    trx.selectFrom("backup_drive_more").select("user_id").where("slot", "=", slot),
  ).executeTakeFirst();
  if (found?.user_id === userId) return;
  await trx.deleteFrom("backup_drive_more").where("slot", "=", slot).execute();
  await trx.deleteFrom("backup_drive_copy").where("slot", "=", slot).execute();
  await trx.deleteFrom("backup_drive_file").where("slot", "=", slot).execute();
  await trx.deleteFrom("backup_drive_noted").where("slot", "=", slot).execute();
  await trx.deleteFrom("backup_drive_space").where("slot", "=", slot).execute();
  const empty = { folder_id: null, connected_at: null, cut_at: null, files_folder_id: null };
  await trx
    .insertInto("backup_drive_more")
    .values({ slot, user_id: userId, install_id: newId(now), created_at: now.toISOString(), ...empty })
    .execute();
};

interface NewDrive {
  userId: string;
  now: Date;
}

const installOf = async ({ db, now, slot, userId }: DriveFolder): Promise<DriveRow> => {
  await db
    .transaction()
    .execute((trx) => (userId === null ? ownerRow(trx, now) : otherRow(trx, slot, { userId, now })));
  return (await driveRowOf(db, slot)) as DriveRow;
};

const isNotOurs = (error: unknown): boolean =>
  error instanceof DriveError && (error.reason === "folderMissing" || error.reason === "wrongFolder");

const isOurs = (drive: DriveClient, folderId: string, { app, environment }: BackupConfig): Promise<boolean> =>
  driveMark.check(drive, { folderId, app, environment }).then(
    () => true,
    (error: unknown) => {
      if (isNotOurs(error)) return false;
      throw error;
    },
  );

const created = async ({ drive, config, now }: DriveFolder, installId: string): Promise<string> => {
  const { app, environment } = config;
  const description = `Copias de ${app} ${environment}: moverla a copias-de-seguridad/${app}/`;
  const folderId = await drive.createFolder({ name: environment, description });
  const mark = { app, environment, installId, createdAt: now.toISOString(), format: 1 as const };
  await driveMark.write(drive, folderId, mark);
  return folderId;
};

// The one this app and environment already has in that account: a new server, whose database is empty, goes on with it, and so
// sees the copies to restore (§12). Only its own project's folders are seen (§2, capa 1).
const foundFolder = async ({ drive, config }: DriveFolder): Promise<string | null> => {
  for (const folderId of await drive.foldersWith(driveMark.nameOf(config.app, config.environment)))
    if (await isOurs(drive, folderId, config)) return folderId;
  return null;
};

// A DriveError when Drive cannot be reached or refuses.
export const ensureDriveFolder = async (folder: DriveFolder): Promise<void> => {
  const { installId, folderId: saved } = await installOf(folder);
  if (saved !== null && (await isOurs(folder.drive, saved, folder.config))) return;
  const folderId = (await foundFolder(folder)) ?? (await created(folder, installId));
  await changeDrive(folder.db, folder.slot, { folder_id: folderId });
};
