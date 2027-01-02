// Tests only (RF-CF-32): after each step of the random walk (filesWalkSteps), what every copy kept in each Google Drive needs and no longer
// has there.
import { gunzipSync } from "node:zlib";
import { openDatabase } from "@backend/db/dialect";
import { backupFileKinds } from "@shared/backup/backupFileKinds";
import { filesNamed } from "./copyFiles";
import { photo } from "./copyFilesFixtures";
import type { FakeDrive } from "./drive/driveFixtures";
import type { FakeDriveFile } from "./drive/fakeDriveFiles";
import { copyOf, forgettingSteps, steps, well, type Walk } from "./filesWalkSteps";

const isThere = ({ trashed }: FakeDriveFile): boolean => !trashed;

const copiesIn = (drive: FakeDrive): FakeDriveFile[] =>
  [...drive.files.values()].filter((file) => isThere(file) && file.name.endsWith(".db.gz"));

const filesIn = (drive: FakeDrive): FakeDriveFile[] =>
  [...drive.files.values()].filter(({ name }) => /\.(?:webp|csv)$/.test(name));

const namesThere = (drive: FakeDrive): Set<string> =>
  new Set(
    filesIn(drive)
      .filter(isThere)
      .map(({ name }) => name),
  );

// Each copy is read once, in memory: a walk makes hundreds.
const read = new WeakMap<Buffer, string[]>();

const neededBy = async ({ bytes }: FakeDriveFile): Promise<string[]> => {
  const known = read.get(bytes);
  if (known) return known;
  const file = gunzipSync(bytes);
  // Of a database in memory SQLite does not take the mark of the WAL (bytes 18 and 19 of its header).
  file.fill(1, 18, 20);
  const db = openDatabase(file);
  const names = await filesNamed(db, backupFileKinds).finally(() => db.destroy());
  read.set(bytes, names);
  return names;
};

// The last one made, in any Drive: nothing it needs goes from the other either, where it may still be sent.
const neededByLast = async (walk: Walk): Promise<string[]> => {
  const copies = [...copiesIn(walk.drive), ...copiesIn(walk.second)];
  const last = copies.sort((a, b) => a.name.localeCompare(b.name)).at(-1);
  return neededBy(last as FakeDriveFile);
};

// The files some copy kept there needs and no longer has.
const lostIn = async (drive: FakeDrive): Promise<string[]> => {
  const there = namesThere(drive);
  const everThere = new Set(filesIn(drive).map(({ name }) => name));
  const lost: string[] = [];
  for (const copy of copiesIn(drive))
    lost.push(...(await neededBy(copy)).filter((name) => everThere.has(name) && !there.has(name)));
  return lost;
};

interface Before {
  drive: FakeDrive;
  // The files there, by their id.
  files: FakeDriveFile[];
}

// What the last copy needs, taken from a Drive, where it may still have to be sent; one that was twice may go.
const takenFromLast = async (walk: Walk, { files }: Before): Promise<FakeDriveFile[]> => {
  const needed = new Set(await neededByLast(walk));
  const names = files.map(({ name }) => name);
  return files
    .filter(({ name }) => needed.has(name) && names.indexOf(name) === names.lastIndexOf(name))
    .filter((file) => !isThere(file));
};

// What some copy lost after this step, in either Drive.
export const walkOn = async (walk: Walk): Promise<unknown[]> => {
  const all = walk.forgets ? { ...steps, ...forgettingSteps } : steps;
  const names = Object.keys(all);
  const name = String(names[walk.random(names.length)]);
  const drives = [walk.drive, walk.second].map((drive) => ({
    drive,
    files: filesIn(drive).filter(isThere),
  }));
  walk.done.push(name);
  await all[name]?.(walk);
  const lost: unknown[] = [];
  for (const before of drives)
    lost.push(...(await lostIn(before.drive)), ...(await takenFromLast(walk, before)));
  return lost;
};

// Without anything wrong, every file of the last copy gets to both, once each.
export const settleWalk = async (walk: Walk): Promise<number[]> => {
  well(walk);
  for (let time = 0; time < 12; time += 1) await copyOf("frequent")(walk);
  return [walk.drive, walk.second].map(
    (drive) => filesIn(drive).filter(isThere).length - namesThere(drive).size,
  );
};

// A Drive that refuses the copies and takes the files has the ones of the last copy, which goes there once it can: what it lacks.
export const refusedWalk = async (walk: Walk): Promise<string[]> => {
  well(walk);
  walk.refusing.add(walk.second);
  await photo(walk, "foto del final");
  for (let time = 0; time < 3; time += 1) await copyOf("frequent")(walk);
  const there = namesThere(walk.second);
  return (await neededByLast(walk)).filter((name) => !there.has(name));
};
