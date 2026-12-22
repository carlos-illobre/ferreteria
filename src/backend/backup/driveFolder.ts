// The copies' folder in Drive, when Drive is connected (ADR-0048 §2 capas 2 and 3, §3.4 and §3.5; RF-CF-11): the
// first time, <ambiente> in the root of Mi unidad with the description that says where to move it, and its mark with
// this install's installId (backup_drive, made once); reconnecting uses the saved folder while Drive shows it with its
// mark, and makes another only when it is gone, in the trash or without it.
import type { Kysely } from "kysely";
import { forUpdate } from "@backend/db/dialect";
import type { Database } from "@backend/db/schema";
import { newId } from "@backend/app/newId";
import type { BackupConfig } from "./backupConfig";
import type { DriveClient } from "./drive/driveClient";
import { DriveError } from "./drive/driveError";
import { driveMark } from "./drive/driveMark";

export interface DriveFolder {
  db: Kysely<Database>;
  drive: DriveClient;
  config: BackupConfig;
  now: Date;
}

interface Install {
  install_id: string;
  folder_id: string | null;
}

// The one row of backup_drive; read with forUpdate so two connections never make two installIds.
const installOf = (db: Kysely<Database>, now: Date): Promise<Install> =>
  db.transaction().execute(async (trx) => {
    const found = await forUpdate(trx.selectFrom("backup_drive").select(["install_id", "folder_id"]))
      .limit(1)
      .executeTakeFirst();
    if (found) return found;
    const install = { install_id: newId(now), folder_id: null };
    await trx
      .insertInto("backup_drive")
      .values({ ...install, created_at: now.toISOString() })
      .execute();
    return install;
  });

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

// A DriveError when Drive cannot be reached or refuses.
export const ensureDriveFolder = async (folder: DriveFolder): Promise<void> => {
  const install = await installOf(folder.db, folder.now);
  const saved = install.folder_id;
  if (saved !== null && (await isOurs(folder.drive, saved, folder.config))) return;
  const folderId = await created(folder, install.install_id);
  await folder.db
    .updateTable("backup_drive")
    .set({ folder_id: folderId })
    .where("install_id", "=", install.install_id)
    .execute();
};
