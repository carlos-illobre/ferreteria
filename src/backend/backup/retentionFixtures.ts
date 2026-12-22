// Tests only (plan C10): copies in the invented Drive of C7, one closing copy a day with a change before it, and
// what backup_run says of them.
import type { Database } from "@backend/db/schema";
import { addSupplier, type CopyBench } from "./copyFixtures";
import { runCopy, type CopyOutcome } from "./runCopy";

type Run = Database["backup_run"];
type CopyRow = Pick<
  Run,
  "copy_kind" | "started_at" | "trashed_at" | "missing_at" | "drive_file_id" | "file_name"
>;

// The closing copy of a day of December 2026 (20:15 in Argentina), after a change of the business data.
export const closing = async (bench: CopyBench, day: number): Promise<CopyOutcome> => {
  await addSupplier(bench, `proveedor-${day}`);
  bench.setNow(`2026-12-${String(day).padStart(2, "0")}T23:15:00.000Z`);
  return runCopy(bench.context, "closing");
};

export const copyRuns = (bench: CopyBench): Promise<CopyRow[]> =>
  bench.db
    .selectFrom("backup_run")
    .select(["copy_kind", "started_at", "trashed_at", "missing_at", "drive_file_id", "file_name"])
    .where("operation", "=", "copy")
    .orderBy("started_at")
    .execute();

export const alerts = (bench: CopyBench): Promise<Pick<Run, "reason" | "reason_params">[]> =>
  bench.db
    .selectFrom("backup_run")
    .select(["reason", "reason_params"])
    .where("operation", "=", "alert")
    .execute();

export const shown = (bench: CopyBench): string[] =>
  bench.copies().map(({ name }) => name.slice(19).replace(/Z-/, " "));

// Monday 21 to Friday 25 of December 2026.
export const week = async (bench: CopyBench): Promise<void> => {
  for (const day of [21, 22, 23, 24, 25]) await closing(bench, day);
};
