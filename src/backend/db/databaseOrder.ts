// RF-CF-33, ADR-0048 §20: a prepared database put in place of the one in use when the server starts, before anything opens it, as
// deploy/backup-restore.sh does with the service stopped: the one in use goes aside with its -wal and -shm, and the
// prepared one takes its name. Every step is a rename on the same disk and the folder says where it got to, so the
// process killed at any of them goes on from there when it starts again. A start with the new one that does not
// get to answer goes back to the one of before by itself, at the next start.
import {
  closeSync,
  existsSync,
  fsyncSync,
  mkdirSync,
  openSync,
  readFileSync,
  renameSync,
  rmSync,
  writeSync,
} from "node:fs";
import { dirname, join } from "node:path";
import * as v from "valibot";

const orderSchema = v.object({
  // ready: to be put in place; trying: in place, and no start with it answered yet; back: the one of before returns.
  state: v.picklist(["ready", "trying", "back"]),
  // The name the one in use gets, beside it. Never a path.
  before: v.pipe(v.string(), v.regex(/^[\w.-]+\.before-\d{8}T\d{6}Z$/)),
  // What whoever asked for it wants to know at the start (backup/recoverTold).
  about: v.unknown(),
});

export type DatabaseOrder = v.InferOutput<typeof orderSchema>;

const ends = ["", "-wal", "-shm"] as const;

const folderOf = (dbFile: string): string => join(dirname(dbFile), ".recover");
const orderFile = (dbFile: string): string => join(folderOf(dbFile), "order.json");
// Where the database to put in place is prepared.
const readyOf = (dbFile: string): string => join(folderOf(dbFile), "ready.db");

// What was renamed stays so after a power cut.
const syncFolder = (folder: string): void => {
  const fd = openSync(folder, "r");
  fsyncSync(fd);
  closeSync(fd);
};

const write = (dbFile: string, order: DatabaseOrder): void => {
  const file = orderFile(dbFile);
  const fd = openSync(`${file}.new`, "w", 0o600);
  writeSync(fd, JSON.stringify(order));
  fsyncSync(fd);
  closeSync(fd);
  renameSync(`${file}.new`, file);
  syncFolder(folderOf(dbFile));
};

const parsed = (text: string): DatabaseOrder | null => {
  try {
    return v.parse(orderSchema, JSON.parse(text));
  } catch {
    return null;
  }
};

// null: none. One that cannot be read (a fault of the disk: it is written whole) is as none while there is a database in use; without
// it nothing starts, since opening would make an empty one.
const read = (dbFile: string): DatabaseOrder | null => {
  if (!existsSync(orderFile(dbFile))) return null;
  const order = parsed(readFileSync(orderFile(dbFile), "utf8"));
  if (!order && !existsSync(dbFile)) throw new Error("The database is aside and its order cannot be read.");
  return order;
};

const moveIfThere = (from: string, to: string): void => {
  if (existsSync(from)) renameSync(from, to);
};

// While the prepared one is there, what has the name in use is still the one of before.
const place = (dbFile: string, before: string): void => {
  const ready = readyOf(dbFile);
  if (!existsSync(ready)) return;
  for (const end of ends) moveIfThere(`${dbFile}${end}`, `${before}${end}`);
  renameSync(ready, dbFile);
  syncFolder(dirname(dbFile));
};

// While the one of before is aside, what has the name in use, and its -wal and -shm, are the new one's.
const putBack = (dbFile: string, before: string): void => {
  if (existsSync(before)) {
    rmSync(`${dbFile}-wal`, { force: true });
    rmSync(`${dbFile}-shm`, { force: true });
    renameSync(before, dbFile);
  }
  for (const end of ["-wal", "-shm"]) moveIfThere(`${before}${end}`, `${dbFile}${end}`);
  syncFolder(dirname(dbFile));
};

// A new, empty folder for what is prepared; whatever an earlier one left goes.
const open = (dbFile: string): string => {
  rmSync(folderOf(dbFile), { recursive: true, force: true });
  mkdirSync(folderOf(dbFile), { mode: 0o700 });
  return readyOf(dbFile);
};

// From here on, the next start puts it in place. The prepared one is whole in its one file.
const give = (dbFile: string, { before, about }: Pick<DatabaseOrder, "before" | "about">): void => {
  const ready = readyOf(dbFile);
  if (!existsSync(ready) || existsSync(`${ready}-wal`)) throw new Error("The database is not ready.");
  const fd = openSync(ready, "r");
  fsyncSync(fd);
  closeSync(fd);
  write(dbFile, { state: "ready", before, about });
};

// At the start, before the database opens. What it leaves in use is the new one (trying) or the one of before (back).
const take = (dbFile: string): DatabaseOrder["state"] | null => {
  const order = read(dbFile);
  if (!order) {
    rmSync(folderOf(dbFile), { recursive: true, force: true });
    return null;
  }
  const before = join(dirname(dbFile), order.before);
  if (order.state === "ready") {
    place(dbFile, before);
    write(dbFile, { ...order, state: "trying" });
    return "trying";
  }
  write(dbFile, { ...order, state: "back" });
  putBack(dbFile, before);
  return "back";
};

// The server answers: nothing is left to do.
const settle = (dbFile: string): void => rmSync(folderOf(dbFile), { recursive: true, force: true });

export const databaseOrder = { open, readyOf, give, read, take, settle };
