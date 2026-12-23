// Tests only (plan C16): what «Copias de seguridad» asks the server, and the operations of the copies written straight
// into backup_run as they would have ended, with invented files and ids, never a real copy.
import type { Kysely } from "kysely";
import type { BackupData } from "@shared/backup/types";
import type { TestApp } from "@backend/app/testApp";
import type { Database } from "@backend/db/schema";
import { emptyRun } from "./emptyRun";

export const screenData = async (test: Pick<TestApp, "request">): Promise<BackupData> =>
  (await (await test.request("/api/backup/backups")).json()) as BackupData;

type Run = Database["backup_run"];

let next = 0;

// A copy that went well, unless `more` says otherwise; it ended a minute after it started.
export const addRun = async (
  db: Kysely<Database>,
  more: Partial<Run> & Pick<Run, "started_at">,
): Promise<string> => {
  next += 1;
  const id = `0193f0c0-0000-7000-8000-${String(next).padStart(12, "0")}`;
  const finished = new Date(Date.parse(more.started_at) + 60_000).toISOString();
  await db
    .insertInto("backup_run")
    .values({
      ...emptyRun,
      id,
      operation: "copy",
      copy_kind: "frecuente",
      status: "done",
      busy: null,
      finished_at: finished,
      file_name: `ferrebress-pruebas-copia-${next}.db.gz`,
      drive_file_id: `archivo-de-prueba-${next}`,
      size_bytes: 1_000_000,
      raw_sha256: `suma-${next}`,
      reason: null,
      reason_params: null,
      is_notified: 1,
      ...more,
    })
    .execute();
  return id;
};
