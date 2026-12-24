// Tests only (plan C11): a server with good copies in the invented Drive of C7 (never Google), made by runCopy from
// testApp's invented database (no real document or photo), and the ways to spoil them.
import { createHash } from "node:crypto";
import { gunzipSync, gzipSync } from "node:zlib";
import type { Migration } from "kysely/migration";
import type { BackupCopyKind } from "@shared/backup/types";
import { migrationFiles } from "@backend/db/migrationFiles";
import type { Database } from "@backend/db/schema";
import { readAccessNow, withAccessNow } from "./accessNow";
import { addSupplier, copyBench, type CopyBench } from "./copyFixtures";
import type { FakeDriveFile } from "./drive/fakeDriveFiles";
import { runCopy } from "./runCopy";

// How the failures name the last good copy of benchWithCopies.
export const daily = "La copia diaria del 20/12/2026 a las 03:00";
const dailyAt = "2026-12-20T06:00:30.000Z";
export const annualAt = "2025-12-20T06:00:30.000Z";

const relabel = async (bench: CopyBench, kind: BackupCopyKind, startedAt: string): Promise<void> => {
  await bench.db
    .updateTable("backup_run")
    .set({ copy_kind: kind })
    .where("started_at", "=", startedAt)
    .execute();
};

// The last good copy, daily, at 03:00 of 20/12/2026 in Argentina; with `older`, first the oldest one kept, annual, a
// year before, with other business data. Both are made by hand, so the retention (C10) keeps them, and then named
// as the timer's. The clock ends the next day.
export const benchWithCopies = async ({ older = false } = {}): Promise<CopyBench> => {
  const bench = await copyBench();
  await bench.db
    .insertInto("param")
    .values({ id: "backupKeepManual", value_e4: 200_000, updated_at: "2025-12-01T00:00:00.000Z" })
    .execute();
  if (older) {
    bench.setNow(annualAt);
    await runCopy(bench.context, "manual");
    await addSupplier(bench, "proveedor-nuevo");
  }
  bench.setNow(dailyAt);
  await runCopy(bench.context, "manual");
  await relabel(bench, "anual", annualAt);
  await relabel(bench, "diaria", dailyAt);
  bench.setNow("2026-12-21T04:00:00.000Z");
  return bench;
};

// The copies' files whose name ends so, in the order they went up.
export const fileNamed = (bench: CopyBench, end: string): FakeDriveFile[] =>
  bench.copies().filter(({ name }) => name.endsWith(end));

// Someone with the Drive token swaps the last good copy for another one and writes its .json to match (S2 report 2
// SRV-1): here the same database compressed again, so only backup_run's SHA-256 can tell.
export const swapInDrive = (bench: CopyBench): void => {
  const [gz] = fileNamed(bench, ".db.gz") as [FakeDriveFile];
  const [json] = fileNamed(bench, ".json") as [FakeDriveFile];
  gz.bytes = gzipSync(gunzipSync(gz.bytes), { level: 1 });
  const sha256 = createHash("sha256").update(gz.bytes).digest("hex");
  editManifest(json, (manifest) => (manifest["sha256"] = sha256));
};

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

// A .json as `bajar` leaves it, of an installation where nothing changed after the copy: preproduction asks for it
// (S7 SRV-2).
export const broughtManifest = async (
  bench: CopyBench,
  target: { app?: string; environment: string },
): Promise<Record<string, unknown>> => {
  const [json] = fileNamed(bench, ".json") as [FakeDriveFile];
  const accessNow = await readAccessNow(bench.db, new Date("2026-12-21T04:00:00.000Z"));
  return { ...(JSON.parse(withAccessNow(json.bytes, accessNow)) as object), ...target };
};
