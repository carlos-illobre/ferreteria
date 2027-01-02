// Tests only (RF-CF-32): after each step of the random walk (filesWalkSteps), what every copy kept in each Google Drive needs and no longer
// has there.
import { createHash } from "node:crypto";
import { readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { tempFolder } from "@backend/app/tempFolder";
import { openDatabase } from "@backend/db/dialect";
import { backupFileKinds } from "@shared/backup/backupFileKinds";
import { filesNamed } from "./copyFiles";
import { photo } from "./copyFilesFixtures";
import type { FakeDrive } from "./drive/driveFixtures";
import type { FakeDriveFile } from "./drive/fakeDriveFiles";
import { rebuildDelta } from "./pageDelta";
import { forgettingSteps, handSteps, incrementalSteps } from "./filesWalkMore";
import { copyOf, steps, troubleSteps, well, type Steps, type Walk } from "./filesWalkSteps";
import { badCopies, isLastGood } from "./filesWalkWhole";

const isThere = ({ trashed }: FakeDriveFile): boolean => !trashed;

const copiesIn = (drive: FakeDrive): FakeDriveFile[] =>
  [...drive.files.values()].filter((file) => isThere(file) && /\.(?:db|inc)\.gz$/.test(file.name));

const filesIn = (drive: FakeDrive): FakeDriveFile[] =>
  [...drive.files.values()].filter(({ name }) => /\.(?:webp|csv)$/.test(name));

const namesThere = (drive: FakeDrive): Set<string> =>
  new Set(
    filesIn(drive)
      .filter(isThere)
      .map(({ name }) => name),
  );

// Each copy is read once, in memory: a walk makes hundreds. By its bytes, so one changed by hand is another.
const read = new WeakMap<Buffer, string[]>();

const sumOf = (bytes: Buffer): string => createHash("sha256").update(bytes).digest("hex");

// An incremental one, with its full one wherever it is, also in the trash: what it needs does not change with it. Nothing, if
// the full one is nowhere or one of them was changed: it can no longer be known.
const wholeOf = async (drive: FakeDrive, copy: FakeDriveFile): Promise<Buffer[]> => {
  if (copy.name.endsWith(".db.gz")) return [copy.bytes].filter((bytes) => bytes.length > 100);
  const { base, baseSha256 } = copy.appProperties;
  const wholes = [...drive.files.values()]
    .filter(({ name, bytes }) => name === base && sumOf(bytes) === baseSha256)
    .map(async (full) => {
      const file = join(tempFolder(), "whole.db");
      await rebuildDelta({ base: full.bytes, delta: copy.bytes, file, maxBytes: 100_000_000 });
      const whole = gzipSync(readFileSync(file));
      rmSync(file);
      return whole;
    });
  return Promise.all(wholes);
};

const neededBy = async (drive: FakeDrive, copy: FakeDriveFile): Promise<string[]> => {
  const known = read.get(copy.bytes);
  if (known) return known;
  const [whole] = await wholeOf(drive, copy);
  if (!whole) return [];
  const file = gunzipSync(whole);
  // Of a database in memory SQLite does not take the mark of the WAL (bytes 18 and 19 of its header).
  file.fill(1, 18, 20);
  const db = openDatabase(file);
  const names = await filesNamed(db, backupFileKinds).finally(() => db.destroy());
  read.set(copy.bytes, names);
  return names;
};

const neededByLast = async (walk: Walk): Promise<string[]> => {
  const copies = [walk.drive, walk.second].flatMap((drive) =>
    copiesIn(drive).map((copy) => ({ drive, copy })),
  );
  copies.sort((a, b) => b.copy.name.localeCompare(a.copy.name));
  const last = copies.slice(0, 1).map(({ drive, copy }) => neededBy(drive, copy));
  return (await Promise.all(last)).flat();
};

interface Before {
  drive: FakeDrive;
  // The files there, by their id.
  files: FakeDriveFile[];
}

// Taken out of a Drive in this step although a copy kept there needs it, or the last one, which may still have to be sent there; one that
// was twice may go.
const takenIn = async (walk: Walk, { drive, files }: Before): Promise<string[]> => {
  const names = files.map(({ name }) => name);
  const taken = files.filter((file) => !isThere(file)).map(({ name }) => name);
  const once = taken.filter((name) => names.indexOf(name) === names.lastIndexOf(name));
  const needed = new Set(await neededByLast(walk));
  for (const copy of copiesIn(drive)) for (const name of await neededBy(drive, copy)) needed.add(name);
  return once.filter((name) => needed.has(name));
};

const stepsOf = (walk: Walk): Steps => ({
  ...{ ...steps, ...incrementalSteps },
  ...(!walk.isCalm && troubleSteps),
  ...(walk.forgets && forgettingSteps),
  ...(walk.isTouched && handSteps),
});

// What some copy lost after this step, in either Drive.
export const walkOn = async (walk: Walk): Promise<unknown[]> => {
  const all = stepsOf(walk);
  const name = String(Object.keys(all)[walk.random(Object.keys(all).length)]);
  const drives = [walk.drive, walk.second].map((drive) => ({
    drive,
    files: filesIn(drive).filter(isThere),
  }));
  walk.done.push(name);
  walk.hasNew = false;
  await all[name]?.(walk);
  const lost: unknown[] = await badCopies(walk, { isSettled: !walk.isTouched });
  for (const before of drives) lost.push(...(await takenIn(walk, before)));
  const isBad = walk.hasNew && !(await isLastGood(walk));
  return [...lost, ...["the new one cannot be restored"].filter(() => isBad)];
};

// Without anything wrong, every file of the last copy gets to both, once each.
export const settleWalk = async (walk: Walk): Promise<number[]> => {
  well(walk);
  for (let time = 0; time < 12; time += 1) {
    await copyOf("frequent")(walk);
    // Nothing changes any more: the next list is of the files, and does not show the last one.
    walk.old.isNext = true;
  }
  walk.old.isNext = false;
  await copyOf("frequent")(walk);
  const bad = await badCopies(walk, { isSettled: true });
  return [
    bad.length,
    ...[walk.drive, walk.second].map(
      (drive) => filesIn(drive).filter(isThere).length - namesThere(drive).size,
    ),
  ];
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
