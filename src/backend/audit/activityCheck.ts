// «Revisar el registro» (RF-AU-13, ADR-0050 §6): the chain walked again, in words: how many entries matched and
// since which day, or the first that does not match («la entrada del 5 de marzo a las 10:02»; the last ones, when they
// were deleted).
import type { Kysely } from "kysely";
import { verifyChain } from "@modules/audit/server/verifyChain";
import type { ActivityCheck } from "@shared/audit/types";
import type { Database } from "@backend/db/schema";
import { businessDay } from "@backend/app/businessDay";
import { monthName } from "@backend/app/monthName";
import { shopClock } from "@backend/app/shopClock";

const dayWords = (instant: Date): string => {
  const day = businessDay(instant);
  return `${Number(day.slice(8, 10))} de ${monthName(day.slice(0, 7))}`;
};

export const activityCheck = async (db: Kysely<Database>, now: Date): Promise<ActivityCheck> => {
  const { ok, checked, since, brokenAt } = await verifyChain(db);
  if (ok || brokenAt === null)
    return { isWhole: true, checked, since: dayWords(since === null ? now : new Date(since)) };
  if (brokenAt.at === null)
    return { isWhole: false, brokenAt: "el final del registro, donde faltan entradas," };
  const at = new Date(brokenAt.at);
  return { isWhole: false, brokenAt: `la entrada del ${dayWords(at)} a las ${shopClock(at)}` };
};
