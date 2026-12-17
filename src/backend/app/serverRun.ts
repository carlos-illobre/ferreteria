// Starts and orderly stops of the server, with no heartbeat (ADR-0024 §3): each start adds a run; a run that never
// stopped crashed, down from its last request served (kept to the minute) until the next start (RNF-20
// downtime.restore).
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import { newId } from "./newId";

export interface StartedRun {
  id: string;
  // How long the server was down if the previous run crashed; null if it stopped in order.
  crashMs: number | null;
}

const start = async (db: Kysely<Database>, now: Date): Promise<StartedRun> => {
  const last = await db
    .selectFrom("server_run")
    .select(["last_request_at", "stopped_at"])
    .orderBy("started_at", "desc")
    .limit(1)
    .executeTakeFirst();
  const id = newId(now);
  const at = now.toISOString();
  await db
    .insertInto("server_run")
    .values({ id, started_at: at, last_request_at: at, stopped_at: null })
    .execute();
  const isCrash = last !== undefined && last.stopped_at === null;
  return { id, crashMs: isCrash ? now.getTime() - Date.parse(last.last_request_at) : null };
};

const touch = async (db: Kysely<Database>, id: string, now: Date): Promise<void> => {
  await db
    .updateTable("server_run")
    .set({ last_request_at: now.toISOString() })
    .where("id", "=", id)
    .execute();
};

const stop = async (db: Kysely<Database>, id: string, now: Date): Promise<void> => {
  await db.updateTable("server_run").set({ stopped_at: now.toISOString() }).where("id", "=", id).execute();
};

export const serverRun = { start, touch, stop };
