// Tests only (plan C11): a server with good copies in the invented Drive of C7 (never Google), made by runCopy from
// testApp's invented database (no real document or photo), and the ways to spoil them.
import type { Migration } from "kysely/migration";
import { migrationFiles } from "@backend/db/migrationFiles";
import type { Database } from "@backend/db/schema";
import { addSupplier, copyBench, type CopyBench } from "./copyFixtures";
import type { FakeDriveFile } from "./drive/fakeDriveFiles";
import { runCopy } from "./runCopy";

// How the failures name the last good copy of benchWithCopies.
export const daily = "La copia diaria del 20/12/2026 a las 03:00";

// The last good copy at 03:00 of 20/12/2026 in Argentina; with `older`, first the oldest one kept, annual, a year
// before, with other business data. The clock ends the next day.
export const benchWithCopies = async ({ older = false } = {}): Promise<CopyBench> => {
  const bench = await copyBench();
  if (older) {
    bench.setNow("2025-12-20T06:00:30.000Z");
    await runCopy(bench.context, "anual");
    await addSupplier(bench, "proveedor-nuevo");
  }
  bench.setNow("2026-12-20T06:00:30.000Z");
  await runCopy(bench.context, "diaria");
  bench.setNow("2026-12-21T04:00:00.000Z");
  return bench;
};

// The copies' files whose name ends so, in the order they went up.
export const fileNamed = (bench: CopyBench, end: string): FakeDriveFile[] =>
  bench.copies().filter(({ name }) => name.endsWith(end));

export const editManifest = (
  file: FakeDriveFile,
  edit: (manifest: Record<string, unknown>) => void,
): void => {
  const manifest = JSON.parse(String(file.bytes)) as Record<string, unknown>;
  edit(manifest);
  file.bytes = Buffer.from(JSON.stringify(manifest));
};

type ShownRun = Pick<
  Database["backup_run"],
  "operation" | "status" | "busy" | "reason" | "reason_params" | "started_at" | "finished_at"
>;

// The tests and the alerts, the test first.
export const testRuns = (bench: CopyBench): Promise<ShownRun[]> =>
  bench.db
    .selectFrom("backup_run")
    .select(["operation", "status", "busy", "reason", "reason_params", "started_at", "finished_at"])
    .where("operation", "in", ["test", "alert"])
    .orderBy("operation", "desc")
    .orderBy("id")
    .execute();

// Today's migrations and one more, newer than any copy.
export const withMigration = (up: Migration["up"]): Record<string, Migration> => ({
  ...migrationFiles,
  "209912312359_prueba_nueva": { up },
});
