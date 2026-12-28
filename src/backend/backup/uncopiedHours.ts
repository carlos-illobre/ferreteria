// «Hay cambios sin copiar desde hace N horas» (CU-20 «ver el estado», RF-CF-13, ADR-0048 §11.10): once a failed copy
// left the alert of changes uncopied over the threshold, the hours since the last good copy ended, counted now, until
// a copy goes well again.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import { lastGoodCopy } from "./lastGoodCopy";

const hourMs = 3_600_000;

export const uncopiedHours = async (db: Kysely<Database>, now: Date): Promise<number | null> => {
  const last = await lastGoodCopy(db, now);
  if (!last) return null;
  const alert = await db
    .selectFrom("backup_run")
    .select("id")
    .where("reason", "=", "uncopiedChanges")
    .where("started_at", ">", last.finishedAt)
    .executeTakeFirst();
  return alert ? Math.floor((now.getTime() - Date.parse(last.finishedAt)) / hourMs) : null;
};
