// RF-AU-15, ADR-0050 §7, ADR-0037: once a day, after its first request was answered, the activity older than the
// years in force is deleted until none is left, 1000 entries per short transaction, yielding between them so other
// requests are not held, and never at once with a check of the chain (auditChainTurn). A lowering still waiting does
// not count yet, so nothing goes sooner than announced; the cut it leaves is remembered, so a cut moved from outside
// shows (S4 SRV-5). Like everything the system does, deleting leaves no entry (RF-AU-02).
// S4 SRV-15, RNF-33: the date that rules is one that has surely come (sureNow), never a clock gone ahead's. A
// database without any day before (just restored, or new) counts a waiting lowering's 7 days again, with its notice.
import type { Kysely } from "kysely";
import { pruneEntries } from "@modules/audit/server/pruneEntries";
import { knownId } from "@backend/app/auditChainCheck";
import { oneAtATime, yieldTurn } from "@backend/app/auditChainTurn";
import { keepingState } from "@backend/app/auditKeeping";
import { restartLowering } from "@backend/app/auditLowering";
import { businessDay } from "@backend/app/businessDay";
import { sureNow } from "@backend/app/sureNow";
import type { Database } from "@backend/db/schema";
import type { DailyTask } from "./runDailyTasks";

const perBatch = 1000;
const yearDays = 365;
// Before any cut was known, a check of the chain is due at once.
const neverChecked = "1970-01-01T00:00:00.000Z";

const keepCut = async (db: Kysely<Database>): Promise<void> => {
  const { pruned_seq, pruned_hash } = await db.selectFrom("audit_head").selectAll().executeTakeFirstOrThrow();
  const cut = { cut_seq: pruned_seq, cut_hash: pruned_hash };
  await db
    .insertInto("audit_chain_check")
    .values({ id: knownId, checked_at: neverChecked, checked: 0, head_seq: null, head_hash: null, ...cut })
    .onConflict((conflict) => conflict.column("id").doUpdateSet(cut))
    .execute();
};

const prune = async (db: Kysely<Database>, now: Date): Promise<void> => {
  const { inForce } = await keepingState(db, now);
  const before = new Date(now);
  before.setUTCFullYear(before.getUTCFullYear() - inForce);
  let deleted = 0;
  for (let batch = perBatch; batch === perBatch; await yieldTurn()) {
    batch = await pruneEntries(db, { before: before.toISOString(), now: now.toISOString(), max: perBatch });
    deleted += batch;
  }
  if (deleted > 0) await keepCut(db);
};

// Without any day before: a new database, or a restored copy, which comes without them.
const isFirstDay = async (db: Kysely<Database>, now: Date): Promise<boolean> =>
  (await db.selectFrom("daily_run").select("day").where("day", "<", businessDay(now)).executeTakeFirst()) ===
  undefined;

export const dailyTask: DailyTask = async ({ db, clock }) => {
  const now = clock();
  if (await isFirstDay(db, now)) await restartLowering(db, now);
  const sure = await sureNow(db, now, yearDays);
  if (sure) await oneAtATime(() => prune(db, sure));
};
