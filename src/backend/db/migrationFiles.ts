// Every migration in migrations/ and in each reusable module's migrations/ (ADR-0022 §3, ADR-0047 §7), found by
// glob and keyed by its file name: a new one needs no registration, and two tasks never pick the same
// <yyyymmddhhmm>_<feature>_<what> name. A module's migration gets how this engine ends a table (strictTable).
import type { Migration } from "kysely/migration";
import type { AccessMigration } from "@modules/access/server/tables";
import { strictTable } from "./dialect";

const files = import.meta.glob<Migration>(["./migrations/*.ts", "!**/*.test.ts"], { eager: true });
const moduleFiles = import.meta.glob<AccessMigration>(["../../modules/*/migrations/*.ts", "!**/*.test.ts"], {
  eager: true,
});

const nameOf = (path: string): string => path.slice(path.lastIndexOf("/") + 1, -".ts".length);

export const migrationFiles: Record<string, Migration> = Object.fromEntries([
  ...Object.entries(files).map(([path, migration]) => [nameOf(path), migration]),
  ...Object.entries(moduleFiles).map(([path, { up }]) => [
    nameOf(path),
    { up: (db) => up(db, strictTable()) } satisfies Migration,
  ]),
]);
