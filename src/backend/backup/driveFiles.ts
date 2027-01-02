// RF-CF-32, ADR-0048 §17: what this server knows of the files each Google Drive has (backup_drive_file), and its folder there, apart
// from the copies' so that listing those stays quick. After a restore nothing is known: it is made again from the folder,
// and each file is kept as long as any copy of before.
import type { Kysely } from "kysely";
import type { BackupConfig } from "./backupConfig";
import type { Database } from "@backend/db/schema";
import type { DriveClient } from "./drive/driveClient";
import type { DriveFile } from "./drive/driveFile";
import { changeDrive, driveRowOf } from "./drives";

// Within SQLite's limit of bound values.
const partSize = 400;

export const inParts = <Item>(items: readonly Item[]): Item[][] =>
  Array.from({ length: Math.ceil(items.length / partSize) }, (_, at) =>
    items.slice(at * partSize, (at + 1) * partSize),
  );

type Target = Pick<BackupConfig, "app" | "environment">;

// With the app too: on a new server its name is all there is to find it by.
export const filesFolderName = ({ app, environment }: Target): string => `${app}-${environment}-archivos`;

export interface FilesFolder {
  db: Kysely<Database>;
  slot: number;
  drive: DriveClient;
  target: Target;
}

export const keepFile = async (
  { db, slot }: Pick<FilesFolder, "db" | "slot">,
  file: Pick<DriveFile, "id" | "name" | "size">,
  needed: { from: string; until: string },
): Promise<void> => {
  const row = {
    ...{ drive_file_id: file.id, size_bytes: file.size },
    ...{ needed_from: needed.from, needed_until: needed.until },
  };
  await db
    .insertInto("backup_drive_file")
    .values({ slot, name: file.name, ...row })
    .onConflict((conflict) => conflict.columns(["slot", "name"]).doUpdateSet(row))
    .execute();
};

// From the beginning: which copies needed them is not known.
const rebuild = async (folder: FilesFolder, folderId: string, now: string): Promise<void> => {
  const known = await folder.db
    .selectFrom("backup_drive_file")
    .select("name")
    .where("slot", "=", folder.slot)
    .executeTakeFirst();
  if (known) return;
  for (const file of await folder.drive.list(folderId))
    await keepFile(folder, file, { from: "", until: now });
};

const otherFolder = async ({ db, slot, drive, target }: FilesFolder): Promise<string> => {
  await db.deleteFrom("backup_drive_file").where("slot", "=", slot).execute();
  const { app, environment } = target;
  const name = filesFolderName(target);
  const description = `Archivos de las copias de ${app} ${environment}: moverla a copias-de-seguridad/${app}/`;
  const [found] = await drive.foldersNamed(name);
  const folderId = found ?? (await drive.createFolder({ name, description }));
  await changeDrive(db, slot, { files_folder_id: folderId });
  return folderId;
};

// The id of its folder: the one kept, the one that account already has (a new server), or a new one; with another than the
// one kept, nothing of before counts.
export const ensureFilesFolder = async (folder: FilesFolder, now: string): Promise<string> => {
  const saved = (await driveRowOf(folder.db, folder.slot))?.filesFolderId ?? null;
  const isThere = saved !== null && (await folder.drive.hasFolder(saved));
  const folderId = isThere ? saved : await otherFolder(folder);
  await rebuild(folder, folderId, now);
  return folderId;
};
