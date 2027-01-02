// RF-CF-32, RF-CF-14, RF-CF-18, ADR-0048 §17: the files a copy needs, when it was made with them: to restore it, those the server does
// not have are brought from whichever Google Drive has them, each checked by its own name (the hash of what it has); and the
// restore test sees that the Drive has them all, as they were sent. One that is nowhere does not stop a restore: what
// named it is left without it when the application starts (missingFiles).
import { createHash, randomUUID } from "node:crypto";
import { mkdir, rename, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Kysely } from "kysely";
import type { BackupFileKind } from "@shared/backup/backupFileKinds";
import type { Database } from "@backend/db/schema";
import { filesNamed, fileSize } from "./copyFiles";
import type { DriveFile } from "./drive/driveFile";
import { isSound } from "./driveFiles";
import type { DriveFolders, OpenedFolder } from "./driveFolders";

const hashOf = (bytes: Buffer): string => createHash("sha256").update(bytes).digest("hex");
const named = (name: string): string => name.slice(0, name.lastIndexOf("."));

// The files of a Drive by their name; one that is not as it was sent is as if it were not there.
const filesIn = async ({ drive, filesFolderId }: OpenedFolder): Promise<Map<string, DriveFile>> => {
  const files = filesFolderId === null ? [] : await drive.list(filesFolderId);
  return new Map(files.filter(isSound).map((file) => [file.name, file]));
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
  // Whether the disk still has its free share after that many bytes more.
  hasRoomFor: (bytes: number) => Promise<boolean>;
}

type Server = Pick<Bringing, "filesDir" | "hasRoomFor">;

// What could not be written whole goes.
const putFile = async (filesDir: string, name: string, bytes: Buffer): Promise<void> => {
  const partial = join(filesDir, `${name}.${randomUUID()}`);
  try {
    await writeFile(partial, bytes);
    await rename(partial, join(filesDir, name));
  } catch (error) {
    await rm(partial, { force: true });
    throw error;
  }
};

const bringOne = async (
  folder: OpenedFolder,
  file: DriveFile,
  { filesDir, hasRoomFor }: Server,
): Promise<"brought" | "bad" | "noRoom"> => {
  if (!(await hasRoomFor(file.size))) return "noRoom";
  const bytes = await folder.drive.download(file.id);
  if (hashOf(bytes) !== named(file.name)) return "bad";
  await putFile(filesDir, file.name, bytes);
  return "brought";
};

// Whatever fails leaves the file for another Drive, or for nobody: the database is restored all the same. The log says it.
const orFalse = (error: unknown): false => {
  console.error("Files of a copy could not be brought:", error);
  return false;
};

// Whether the disk got full.
const bringFrom = async (folder: OpenedFolder, lacking: Set<string>, server: Server): Promise<boolean> => {
  const there = await filesIn(folder);
  const files = [...lacking].flatMap((name) => there.get(name) ?? []);
  for (const file of files) {
    const ended = await bringOne(folder, file, server).catch(orFalse);
    if (ended === "noRoom") return true;
    if (ended === "brought") lacking.delete(file.name);
  }
  return false;
};

// A copy brought by hand may be restored without any Drive connected.
const openedOf = async (folders: Bringing["folders"]): Promise<OpenedFolder[]> => {
  const all = await folders()
    .then((found) => found.all())
    .catch(orFalse);
  return all ? all.opened : [];
};

export interface Brought {
  brought: number;
  missing: number;
  isFull: boolean;
}

const lackingHere = async (
  restored: Kysely<Database>,
  { filesDir, kinds }: Bringing,
): Promise<Set<string>> => {
  const lacking = new Set<string>();
  for (const name of await filesNamed(restored, kinds))
    if ((await fileSize(filesDir, name)) === null) lacking.add(name);
  return lacking;
};

export const bringFiles = async (restored: Kysely<Database>, bringing: Bringing): Promise<Brought> => {
  const lacking = await lackingHere(restored, bringing);
  const needed = lacking.size;
  if (needed === 0) return { brought: 0, missing: 0, isFull: false };
  await mkdir(bringing.filesDir, { recursive: true });
  for (const folder of await openedOf(bringing.folders))
    if (await bringFrom(folder, lacking, bringing).catch(orFalse))
      return { brought: needed - lacking.size, missing: lacking.size, isFull: true };
  return { brought: needed - lacking.size, missing: lacking.size, isFull: false };
};
