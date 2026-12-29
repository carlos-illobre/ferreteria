// ADR-0060 §5 (RNF-30): how much one account may leave at once: undecided reviews, and entries in the last hour. Past it the
// device keeps the next ones and tries later.
import type { Kysely } from "kysely";
import type { OfflineLimits } from "./offlineSetup";
import type { OfflineQueueTables } from "./tables";

const hourMs = 60 * 60 * 1000;

type Own = Kysely<OfflineQueueTables>;

const openReviews = (db: Own, userId: string, max: number) =>
  db
    .selectFrom("offline_review")
    .select("id")
    .where("user_id", "=", userId)
    .where("decided_at", "is", null)
    .limit(max)
    .execute();

const lastHour = (db: Own, { userId, now }: { userId: string; now: Date }, max: number) =>
  db
    .selectFrom("offline_entry")
    .innerJoin("offline_key", "offline_key.id", "offline_entry.key_id")
    .select("offline_entry.position")
    .where("offline_key.user_id", "=", userId)
    .where("offline_entry.arrived_at", ">", new Date(now.getTime() - hourMs).toISOString())
    .where("offline_entry.arrived_at", "<=", now.toISOString())
    .limit(max)
    .execute();

export const hasTooMany = async (
  db: Own,
  who: { userId: string; now: Date },
  limits: OfflineLimits,
): Promise<boolean> =>
  (await openReviews(db, who.userId, limits.openReviews)).length >= limits.openReviews ||
  (await lastHour(db, who, limits.hourlyEntries)).length >= limits.hourlyEntries;
