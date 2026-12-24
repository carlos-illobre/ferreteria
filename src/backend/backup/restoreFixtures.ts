// Tests only (plan C14): the restore command on a server with good copies in the invented Drive of C7 (never
// Google), what it printed, and the restored database it left.
import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Kysely } from "kysely";
import { migrationFiles } from "@backend/db/migrationFiles";
import { openDatabase } from "@backend/db/dialect";
import type { Database } from "@backend/db/schema";
import type { CopyBench } from "./copyFixtures";
import { restoreCommand } from "./restoreCommand";
import type { RestoreContext } from "./restoreRun";

export interface Said {
  status: number;
  lines: string[];
}

// A disk of 100 GB with 50 free, whatever the disk running the tests.
export const roomyDisk: RestoreContext["disk"] = async () => ({ freeBytes: 50e9, totalBytes: 100e9 });

export const restoreWith = async (
  bench: CopyBench,
  args: readonly string[],
  {
    migrations = migrationFiles,
    disk = roomyDisk,
  }: Partial<Pick<RestoreContext, "migrations" | "disk">> = {},
): Promise<Said> => {
  const lines: string[] = [];
  const print = (line: string): void => void lines.push(line);
  const status = await restoreCommand(args, { ...bench.context, migrations, print, disk });
  return { status, lines };
};

// Where the script asks the restored database to be left, beside the live one.
export const readyFile = (bench: CopyBench): string => join(bench.dataDir, ".restore", "ready.db");

export const before = "ferrebress.db.before-20261221T040000Z";

// The three files a database may leave, those that exist.
export const filesOf = (file: string): string[] =>
  ["", "-wal", "-shm"].filter((end) => existsSync(`${file}${end}`)).map((end) => `${file}${end}`);

export const openReady = (bench: CopyBench): Kysely<Database> => openDatabase(readyFile(bench));

export const downloads = (bench: CopyBench): string[] =>
  bench.drive.calls.filter((call) => call.includes("alt=media"));
