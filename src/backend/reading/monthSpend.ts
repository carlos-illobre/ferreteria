// RF-GE-08 RNF-23, ADR-0034 §6: the business month's AI spending against Administración's cap (aiMax, US$):
// from 80 % the photo box says so; at 100 % photos are no longer read. A cap of 0 reads none. With a free account nothing is
// spent, so what a paid one spent before does not stop it. With no model chosen, or without its key, nothing is read
// (RF-GE-10, RF-GE-11).
import type { StartContext } from "@backend/app/featureModules";
import { businessDay } from "@backend/app/businessDay";
import { readParams } from "@backend/app/readParams";
import type { AiPlan, AiSpend } from "@shared/reading/types";
import { readerInUse } from "./readerInUse";

const spentThisMonth = async ({ db, clock }: StartContext): Promise<number> => {
  const { spent } = await db
    .selectFrom("ai_reading")
    .select((eb) => eb.fn.sum<number | string | null>("cost_usd_e6").as("spent"))
    .where("day", ">=", `${businessDay(clock()).slice(0, 7)}-01`)
    .executeTakeFirstOrThrow();
  return Number(spent ?? 0);
};

export const spendAgainstCap = async (
  run: StartContext,
  plan: AiPlan,
): Promise<{ spentUsdE6: number; capUsdE6: number }> => ({
  spentUsdE6: plan === "free" ? 0 : await spentThisMonth(run),
  // aiMax comes in ten-thousandths of a dollar; the costs in millionths.
  capUsdE6: (await readParams(run.db)).aiMax * 100,
});

export const monthSpend = async (run: StartContext): Promise<AiSpend> => {
  const use = await readerInUse(run);
  if (typeof use === "string") return "notChosen";
  const { spentUsdE6, capUsdE6 } = await spendAgainstCap(run, use.plan);
  if (spentUsdE6 >= capUsdE6) return "over";
  return spentUsdE6 >= capUsdE6 * 0.8 ? "near" : "ok";
};
