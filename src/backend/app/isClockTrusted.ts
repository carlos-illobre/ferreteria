// RNF-33, RF-VE-13: whether what the server's clock says may open and close cash registers by itself: not while it jumped and has not
// gone a whole day without doing it again. A new or restored database knows of no jump: it is trusted. The jump was written before
// any action ran (sureNow, requestGuard).
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";

const daySeconds = 24 * 60 * 60;

export const isClockTrusted = async (db: Kysely<Database>): Promise<boolean> => {
  const clock = await db.selectFrom("sure_clock").select(["jumped_at", "steady_s"]).executeTakeFirst();
  return !clock?.jumped_at || clock.steady_s >= daySeconds;
};
