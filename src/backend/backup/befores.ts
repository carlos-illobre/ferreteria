// RF-CF-33, ADR-0048 §20: the databases of before, each kept beside the one in use when a copy was recovered, from the screen or by the
// terminal: to go back to one («Volver atrás»), and to delete it, since each takes as much disk as the one in use. None
// goes by itself.
import { readdir, rm, stat } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import type { Kysely } from "kysely";
import type { RecoverCopy } from "@shared/backup/types";
import { deleteFile } from "@backend/app/deleteFile";
import { openDatabase } from "@backend/db/dialect";
import { filesOfDatabase } from "@backend/db/filesOfDatabase";
import type { Database } from "@backend/db/schema";
import { whenText } from "@backend/app/whenText";

const beforeMark = /\.before-(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z$/;

// When it was the one in use; null: not the name of one of this database.
export const beforeAt = (dbFile: string, name: string): Date | null => {
  const isOwn = name.startsWith(`${basename(dbFile)}.before-`);
  const [, year, month, day, hour, minute, second] = (isOwn && beforeMark.exec(name)) || [];
  return year ? new Date(`${year}-${month}-${day}T${hour}:${minute}:${second}.000Z`) : null;
};

export const beforeName = (dbFile: string, now: Date): string =>
  `${basename(dbFile)}.before-${now.toISOString().replace(/[-:]|\.\d{3}/g, "")}`;

// With its -wal and -shm.
const sizeOf = async (file: string): Promise<number> => {
  const sizes = await Promise.all(
    ["", "-wal", "-shm"].map((end) =>
      stat(`${file}${end}`).then(
        ({ size }) => size,
        () => 0,
      ),
    ),
  );
  return sizes.reduce((total, size) => total + size, 0);
};

// The newest first. A database in memory (the tests') has no folder.
export const beforesOf = async (dbFile: string, now: Date): Promise<RecoverCopy[]> => {
  if (!dbFile) return [];
  const found: { at: Date; id: string }[] = [];
  for (const id of await readdir(dirname(dbFile))) {
    const at = beforeAt(dbFile, id);
    if (at) found.push({ at, id });
  }
  found.sort((a, b) => b.at.getTime() - a.at.getTime());
  return Promise.all(
    found.map(async ({ at, id }) => ({
      ...{ id, when: whenText(at, now), kind: null, isIncremental: false, drives: [] },
      sizeBytes: await sizeOf(join(dirname(dbFile), id)),
    })),
  );
};

export interface Deleting {
  db: Kysely<Database>;
  dbFile: string;
  filesDir: string;
}

// Only what this one alone kept: neither the one in use nor another of before names it (deleteFile).
const deleteItsFiles = async ({ db, filesDir }: Deleting, names: ReadonlySet<string>): Promise<void> => {
  const inUse = await filesOfDatabase(db);
  for (const name of names) if (!inUse.has(name)) await deleteFile(filesDir, name);
};

const namesOf = async (file: string): Promise<ReadonlySet<string>> => {
  try {
    const before = openDatabase(file);
    return await filesOfDatabase(before).finally(() => before.destroy());
  } catch (error) {
    console.error("A database of before could not be read; the daily sweep takes its files:", error);
    return new Set();
  }
};

// Whether there was one of that name to delete. The database first: what is left of one cut halfway is offered to nobody.
// Then the files it alone kept (app/keptByBefore).
export const deleteBefore = async (deleting: Deleting, id: string): Promise<boolean> => {
  const file = join(dirname(deleting.dbFile), id);
  if (!beforeAt(deleting.dbFile, id) || (await sizeOf(file)) === 0) return false;
  const names = await namesOf(file);
  for (const end of ["", "-wal", "-shm"]) await rm(`${file}${end}`, { force: true });
  await deleteItsFiles(deleting, names);
  return true;
};
