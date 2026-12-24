// «Revisar el registro» (RF-AU-13, ADR-0050 §6): the chain walked again as the daily check does (checkChain, one at a
// time, yielding between pages), in words: how many entries matched and
// since which day, or the first that does not match («la entrada del 5 de marzo a las 10:02»; the last ones, when they
// were deleted).
import type { Kysely } from "kysely";
import type { ActivityCheck } from "@shared/audit/types";
import type { Database } from "@backend/db/schema";
import { checkChain } from "@backend/app/auditChainCheck";
import { shopClock } from "@backend/app/shopClock";
import { dayWords } from "@backend/app/dayWords";

export const activityCheck = async (db: Kysely<Database>, now: Date): Promise<ActivityCheck> => {
  const { check, broken } = await checkChain(db);
  const { checked, since } = check;
  const brokenAt = broken[0];
  if (brokenAt === undefined)
    return { isWhole: true, checked, since: dayWords(since === null ? now : new Date(since)) };
  if (brokenAt.at === null)
    return { isWhole: false, brokenAt: "el final del registro, donde faltan entradas," };
  const at = new Date(brokenAt.at);
  return { isWhole: false, brokenAt: `la entrada del ${dayWords(at)} a las ${shopClock(at)}` };
};
