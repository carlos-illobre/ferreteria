// What could not be written because the database was locked or its disk full (isDatabaseStuck, S5 SRV-9): writing it
// right then would hold the whole server again until it gives up. It waits in memory, one of each key and up to
// waitingMost, and is written once an action could write (tell, server.ts). A restart loses it: the service's log has
// it.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";

type Work = () => Promise<void>;

const waitingMost = 200;
// By database, so nothing of one is ever written in another.
const waiting = new WeakMap<Kysely<Database>, Map<string, Work>>();

const keep = (db: Kysely<Database>, key: string, work: Work): void => {
  const kept = waiting.get(db) ?? new Map<string, Work>();
  waiting.set(db, kept);
  if (kept.has(key) || kept.size < waitingMost) kept.set(key, work);
};

const tell = async (db: Kysely<Database>): Promise<void> => {
  const kept = waiting.get(db);
  if (!kept) return;
  waiting.delete(db);
  for (const work of kept.values()) await work();
};

export const onceDatabaseIsBack = { keep, tell };
