// RF-CF-33, ADR-0048 §20: the files no cleaner may delete, whatever it cleans: those some other database of this server names: one of
// before, kept beside the one in use when a copy was recovered (from the screen or the terminal), or the one being prepared.
// Going back to it would bring it damaged. One that cannot be read says nothing of its files: none is deleted until it
// can, or it is gone; the sweeps of the day and of the start come by again.
import { readdir, stat } from "node:fs/promises";
import { dirname, join } from "node:path";
import { openDatabase } from "@backend/db/dialect";
import { filesOfDatabase } from "@backend/db/filesOfDatabase";

const beforeName = /\.before-\d{8}T\d{6}Z$/;

interface Read {
  mark: string;
  names: ReadonlySet<string>;
}

// By its path; read again only if it changed.
const read = new Map<string, Read>();

const sizeAndTime = async (file: string): Promise<string | null> =>
  stat(file).then(
    ({ size, mtimeMs }) => `${size}-${mtimeMs}`,
    () => null,
  );

// The files live beside the database (startServer).
const othersOf = async (dataDir: string): Promise<string[]> => [
  ...(await readdir(dataDir)).filter((name) => beforeName.test(name)).map((name) => join(dataDir, name)),
  join(dataDir, ".recover", "ready.db"),
];

const namesIn = async (file: string, mark: string): Promise<ReadonlySet<string>> => {
  const known = read.get(file);
  if (known?.mark === mark) return known.names;
  const db = openDatabase(file);
  const names = await filesOfDatabase(db).finally(() => db.destroy());
  // Opening it may have tidied its -wal into it.
  read.set(file, { mark: String(await sizeAndTime(file)), names });
  return names;
};

const isNamedIn = async (file: string, name: string): Promise<boolean> => {
  const mark = await sizeAndTime(file);
  if (mark === null) return false;
  return namesIn(file, mark).then(
    (names) => names.has(name),
    (error: unknown) => {
      console.error("A database of before could not be read: its files stay:", error);
      return true;
    },
  );
};

// name: as the files folder has it.
export const isKeptByBefore = async (filesDir: string, name: string): Promise<boolean> => {
  for (const file of await othersOf(dirname(filesDir))) if (await isNamedIn(file, name)) return true;
  return false;
};
