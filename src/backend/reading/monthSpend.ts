// RF-GE-08 RNF-23, ADR-0034 §6: the business month's AI spending against Administración's cap (aiMax, US$):
// from 80 % the photo box says so; at 100 % photos are no longer read. A cap of 0 reads none.
import type { Kysely } from "kysely";
import { businessDay } from "@backend/app/businessDay";
import { readParams } from "@backend/app/readParams";
import type { Database } from "@backend/db/schema";
import type { AiSpend } from "@shared/reading/types";

export const monthSpend = async (db: Kysely<Database>, now: Date): Promise<AiSpend> => {
  const { aiMax } = await readParams(db);
  const { spent } = await db
    .selectFrom("ai_reading")
    .select((eb) => eb.fn.sum<number | string | null>("cost_usd_e6").as("spent"))
    .where("day", ">=", `${businessDay(now).slice(0, 7)}-01`)
    .executeTakeFirstOrThrow();
  // aiMax comes in ten-thousandths of a dollar; the costs in millionths.
  const capUsdE6 = aiMax * 100;
  const spentUsdE6 = Number(spent ?? 0);
  if (spentUsdE6 >= capUsdE6) return "over";
  return spentUsdE6 >= capUsdE6 * 0.8 ? "near" : "ok";
};
