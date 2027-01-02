// RF-CF-32, ADR-0048 §17: what this server knows of the files each Google Drive has (backup_drive_file), and its folder there, apart
// from the copies' so that listing those stays quick. Before sending, what is there is what its folder says; after a restore nothing
// is known, and each file found is kept as long as any copy of before.
import type { Kysely } from "kysely";
import type { BackupConfig } from "./backupConfig";
import type { Database } from "@backend/db/schema";
import type { DriveClient } from "./drive/driveClient";
import type { DriveFile } from "./drive/driveFile";
import { changeDrive, driveRowOf } from "./drives";

type Target = Pick<BackupConfig, "app" | "environment">;

// With the app too: on a new server its name is all there is to find it by.
export const filesFolderName = ({ app, environment }: Target): string => `${app}-${environment}-archivos`;

export interface FilesFolder {
  db: Kysely<Database>;
  slot: number;
  drive: DriveClient;
  target: Target;
}

const otherFolder = async ({ db, slot, drive, target }: FilesFolder): Promise<string> => {
  const { app, environment } = target;
  const name = filesFolderName(target);
  const description = `Archivos de las copias de ${app} ${environment}: moverla a copias-de-seguridad/${app}/`;
  const [found] = await drive.foldersNamed(name);
  const folderId = found ?? (await drive.createFolder({ name, description }));
  await changeDrive(db, slot, { files_folder_id: folderId });
  return folderId;
};

// The id of its folder: the one kept, the one that account already has (a new server), or a new one.
const folderOf = async (folder: FilesFolder): Promise<string> => {
  const saved = (await driveRowOf(folder.db, folder.slot))?.filesFolderId ?? null;
  const isThere = saved !== null && (await folder.drive.hasFolder(saved));
  return isThere ? saved : otherFolder(folder);
};

// One is as it was sent when its sum is its name; a file of Drive without a sum is taken by its name.
export const isSound = ({ name, sha256Checksum }: DriveFile): boolean =>
  sha256Checksum === undefined || sha256Checksum === name.slice(0, name.lastIndexOf("."));

export const fileRows = (db: Kysely<Database>, slot: number): Promise<Database["backup_drive_file"][]> =>
  db.selectFrom("backup_drive_file").selectAll().where("slot", "=", slot).execute();

const setFile = async (
  { db, slot }: FilesFolder,
  name: string,
  driveFileId: string | null,
): Promise<void> => {
  await db
    .updateTable("backup_drive_file")
    .set({ drive_file_id: driveFileId })
    .where("slot", "=", slot)
    .where("name", "=", name)
    .execute();
};

// One nobody noted: of before a restore, or of a new server. Which copies need it is not known: every one until now.
const addFound = async ({ db, slot }: FilesFolder, file: DriveFile, now: string): Promise<void> => {
  const row = { slot, name: file.name, drive_file_id: file.id, size_bytes: file.size };
  await db
    .insertInto("backup_drive_file")
    .values({ ...row, needed_from: "", needed_until: now })
    .execute();
};

// What its folder really has, each time: one somebody deleted or changed there is sent again. Answers the folder's id.
export const matchFolder = async (folder: FilesFolder, now: string): Promise<string> => {
  const folderId = await folderOf(folder);
  const sound = (await folder.drive.list(folderId)).filter(isSound);
  const there = new Map(sound.map((file) => [file.name, file]));
  const rows = await fileRows(folder.db, folder.slot);
  const idOf = (name: string): string | null => there.get(name)?.id ?? null;
  for (const { name } of rows.filter((row) => row.drive_file_id !== idOf(row.name)))
    await setFile(folder, name, idOf(name));
  const known = new Set(rows.map(({ name }) => name));
  for (const file of there.values()) if (!known.has(file.name)) await addFound(folder, file, now);
  return folderId;
};
