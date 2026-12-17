// CU-02, RF-CF-04: the parameters of Administración Vender uses, in their own unit (readParams keeps them in
// ten-thousandths): markups (RF-PR-02), rounding multiple (RF-PR-07), manual price threshold (RF-PR-10),
// surcharges by payment method (RF-PR-11), sale steps (RF-VE-07) and the below-cost threshold (RF-AN-03).
import type { Kysely } from "kysely";
import { readParams } from "@backend/app/readParams";
import type { Database } from "@backend/db/schema";
import { paymentMethodIds } from "@shared/sell/schemas";
import type { PaymentMethodId, PricingSettings } from "@shared/sell/types";

export interface SellParams extends Omit<PricingSettings, "supplierDiscounts"> {
  surcharges: Record<PaymentMethodId, number>;
  belowCost: number;
}

export const sellParams = async (db: Kysely<Database>): Promise<SellParams> => {
  const e4 = await readParams(db);
  const of = (id: keyof typeof e4): number => e4[id] / 10_000;
  return {
    markups: [of("pcts0"), of("pcts1"), of("pcts2"), of("pcts3"), of("pcts4")],
    roundMultiple: of("round"),
    manualPriceThreshold: of("manualTh"),
    unitSteps: { m: of("step0"), kg: of("step1"), l: of("step2") },
    surcharges: Object.fromEntries(
      paymentMethodIds.map((id, index) => [id, of(`pay${index}` as keyof typeof e4)]),
    ) as Record<PaymentMethodId, number>,
    belowCost: of("belowCost"),
  };
};
