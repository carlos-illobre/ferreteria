// Every migration in migrations/, found by glob and keyed by its file name (ADR-0022 §3): a new one needs no
// registration, and two tasks never pick the same <yyyymmddhhmm>_<feature>_<what> name.
import type { Migration } from "kysely/migration";

const files = import.meta.glob<Migration>(["./migrations/*.ts", "!**/*.test.ts"], { eager: true });

export const migrationFiles: Record<string, Migration> = Object.fromEntries(
  Object.entries(files).map(([path, migration]) => [
    path.slice("./migrations/".length, -".ts".length),
    migration,
  ]),
);
