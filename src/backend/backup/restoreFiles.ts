// RF-CF-32, RF-CF-14, RF-CF-18, ADR-0048 §17: the files a copy needs, when it was made with them: to restore it, those the server does
// not have are brought from whichever Google Drive has them, each checked by its own name (the hash of what it has); and the
// restore test sees that the Drive has them all, as they were sent. One that is nowhere does not stop a restore: what
// named it is left without it when the application starts (missingFiles).
import { createHash, randomUUID } from "node:crypto";
import { mkdir, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Kysely } from "kysely";
import type { BackupFileKind } from "@shared/backup/backupFileKinds";
import type { Database } from "@backend/db/schema";
import { filesNamed, fileSize } from "./copyFiles";
import type { DriveFile } from "./drive/driveFile";
import type { DriveFolders, OpenedFolder } from "./driveFolders";

const hashOf = (bytes: Buffer): string => createHash("sha256").update(bytes).digest("hex");
const named = (name: string): string => name.slice(0, name.lastIndexOf("."));

// The files of a Drive by their name; the one whose size or sum is not the one of its name is as if it were not there.
const filesIn = async ({ drive, filesFolderId }: OpenedFolder): Promise<Map<string, DriveFile>> => {
  const files = filesFolderId === null ? [] : await drive.list(filesFolderId);
  const sound = files.filter(
    ({ name, sha256Checksum }) => sha256Checksum === undefined || sha256Checksum === named(name),
  );
  return new Map(sound.map((file) => [file.name, file]));
};

// How many the copy needs that the Drive lacks.
export const lackingFiles = async (
  copy: Kysely<Database>,
  folder: OpenedFolder,
  kinds: readonly BackupFileKind[],
): Promise<number> => {
  if (kinds.length === 0) return 0;
  const there = await filesIn(folder);
  return (await filesNamed(copy, kinds)).filter((name) => !there.has(name)).length;
};

interface Bringing {
  folders: () => Promise<DriveFolders>;
  filesDir: string;
  kinds: readonly BackupFileKind[];
}

const bringOne = async (folder: OpenedFolder, file: DriveFile, filesDir: string): Promise<boolean> => {
  const bytes = await folder.drive.download(file.id);
  if (hashOf(bytes) !== named(file.name)) return false;
  const partial = join(filesDir, `${file.name}.${randomUUID()}`);
  await writeFile(partial, bytes);
  await rename(partial, join(filesDir, file.name));
  return true;
};

// Whatever fails leaves the file for another Drive, or for nobody: the database is restored all the same. The log says it.
const orFalse = (error: unknown): false => {
  console.error("Files of a copy could not be brought:", error);
  return false;
};

const bringFrom = async (folder: OpenedFolder, lacking: Set<string>, filesDir: string): Promise<void> => {
  const there = await filesIn(folder);
  const files = [...lacking].flatMap((name) => there.get(name) ?? []);
  for (const file of files)
    if (await bringOne(folder, file, filesDir).catch(orFalse)) lacking.delete(file.name);
};

// A copy brought by hand may be restored without any Drive connected.
const openedOf = async (folders: Bringing["folders"]): Promise<OpenedFolder[]> => {
  const all = await folders()
    .then((found) => found.all())
    .catch(orFalse);
  return all ? all.opened : [];
};

export const bringFiles = async (
  restored: Kysely<Database>,
  { folders, filesDir, kinds }: Bringing,
): Promise<{ brought: number; missing: number }> => {
  const lacking = new Set<string>();
  for (const name of await filesNamed(restored, kinds))
    if ((await fileSize(filesDir, name)) === null) lacking.add(name);
  const needed = lacking.size;
  if (needed === 0) return { brought: 0, missing: 0 };
  await mkdir(filesDir, { recursive: true });
  for (const folder of await openedOf(folders)) await bringFrom(folder, lacking, filesDir).catch(orFalse);
  return { brought: needed - lacking.size, missing: lacking.size };
};
