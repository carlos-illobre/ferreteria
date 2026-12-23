// The invented record of «Copias de seguridad» (CU-20, RF-CF-12, RF-CF-20) for `pnpm dev:full` and the end-to-end
// tests: yesterday's copies in the shop's hours, one without changes, the closing copy, a restore test and an alert.
// No connection with Drive: the server shows them without Drive connected (or without the copies configured).
import type { Kysely } from "kysely";
import type { Database } from "../schema";

type Run = Database["backup_run"];

const hoursBefore = (clock: Date, hours: number): string =>
  new Date(clock.getTime() - hours * 60 * 60 * 1000).toISOString();

const unknown = {
  drive_file_id: null,
  raw_bytes: null,
  sha256: null,
  raw_sha256: null,
  trashed_at: null,
  keep_count: null,
  keep_until: null,
  missing_at: null,
  deletion_notice_at: null,
  mark_install_id: null,
  reason: null,
  reason_params: null,
} as const;

const run = (clock: Date, n: number, more: Partial<Run> & { hoursAgo: number }): Run => {
  const { hoursAgo, ...rest } = more;
  return {
    ...unknown,
    id: `00000000-0000-7000-8000-00000000200${n}`,
    operation: "copy",
    copy_kind: "frecuente",
    status: "done",
    busy: null,
    started_at: hoursBefore(clock, hoursAgo),
    finished_at: hoursBefore(clock, hoursAgo - 0.02),
    file_name: `ferrebress-pruebas-copia-de-prueba-${n}.db.gz`,
    size_bytes: 12_600_000 + n * 100_000,
    is_notified: 1,
    ...rest,
  };
};

export const seed = async (db: Kysely<Database>, clock: Date): Promise<void> => {
  await db
    .insertInto("backup_run")
    .values([
      run(clock, 1, { hoursAgo: 25 }),
      run(clock, 2, { hoursAgo: 23, status: "unchanged", file_name: null, size_bytes: null }),
      run(clock, 3, { hoursAgo: 21 }),
      run(clock, 4, { hoursAgo: 18.75, copy_kind: "diaria" }),
      run(clock, 5, { hoursAgo: 18, operation: "test", copy_kind: null, file_name: null, size_bytes: null }),
      run(clock, 6, {
        hoursAgo: 17.9,
        operation: "alert",
        copy_kind: null,
        file_name: null,
        size_bytes: null,
        reason: "sizeJump",
        reason_params: JSON.stringify({ percent: 64, isSmaller: false }),
      }),
    ])
    .execute();
};
