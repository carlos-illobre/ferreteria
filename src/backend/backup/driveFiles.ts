// RF-CF-32, ADR-0048 §17: what this server knows of the files each Google Drive has (backup_drive_file), and its folder there, apart
// from the copies' so that listing those stays quick. Before sending, what is there is what its folder says; after a restore nothing
// is known (freeFiles decides what may go).
import type { Kysely } from "kysely";
import { groupBy } from "@shared/arrays/groupBy";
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

// One no noted copy needs: of before a restore, or of a new server.
const addFound = async ({ db, slot }: FilesFolder, { id, name, size }: DriveFile): Promise<void> => {
  const row = { slot, name, drive_file_id: id, size_bytes: size };
  await db
    .insertInto("backup_drive_file")
    .values({ ...row, needed_from: "", needed_until: "" })
    .execute();
};

// The one that is already known, if it is among them. Twice the same file (a list that did not show it yet): only one stays.
const keepOne = async ({ drive }: FilesFolder, same: DriveFile[], known: string | null): Promise<string> => {
  const kept = same.find(({ id }) => id === known) ?? (same[0] as DriveFile);
  for (const { id } of same) if (id !== kept.id) await drive.trash(id);
  return kept.id;
};

type Row = Database["backup_drive_file"];

// listed: the ones of its name. null: it is not there as it was sent. One the list does not show is asked for by its id.
const idNow = async (
  folder: FilesFolder,
  { folderId, listed }: { folderId: string; listed: readonly DriveFile[] },
  row: Row,
): Promise<string | null> => {
  const same = listed.filter(isSound);
  if (same.length > 0) return keepOne(folder, same, row.drive_file_id);
  const { drive_file_id: known } = row;
  if (known === null || listed.some(({ id }) => id === known)) return null;
  return (await folder.drive.isThere(known, folderId)) ? known : null;
};

const addUnknown = async (folder: FilesFolder, listed: readonly DriveFile[], rows: readonly Row[]) => {
  const known = new Set(rows.map(({ name }) => name));
  const found = listed.filter((file) => isSound(file) && !known.has(file.name));
  for (const same of groupBy(found, ({ name }) => name).values())
    await addFound(folder, { ...(same[0] as DriveFile), id: await keepOne(folder, same, null) });
};

// What its folder really has, each time: one somebody deleted or changed there is sent again. Answers the folder's id.
export const matchFolder = async (folder: FilesFolder): Promise<string> => {
  const folderId = await folderOf(folder);
  const listed = await folder.drive.list(folderId);
  const rows = await fileRows(folder.db, folder.slot);
  await addUnknown(folder, listed, rows);
  const byName = groupBy(listed, ({ name }) => name);
  for (const row of rows) {
    const id = await idNow(folder, { folderId, listed: byName.get(row.name) ?? [] }, row);
    if (id !== row.drive_file_id) await setFile(folder, row.name, id);
  }
  return folderId;
};
