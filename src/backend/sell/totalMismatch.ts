// RF-SC-15 (ADR-0060 §5): what a sale made without internet was charged against what it would be today: the surcharge or the
// rounding may have changed since. isExplained: the total does come from its own prices and surcharge, rounded up by no
// more than one multiple; if it does not, no change of a setting explains it. null: nothing to tell.
import { paramCatalog } from "@shared/admin/paramCatalog";
import type { AnomalyData } from "@shared/anomalies/types";
import { chargeTotal } from "@shared/sell/chargeTotal";
import { toCents } from "@shared/units/toCents";

export interface OfflineCharge {
  // What its lines add up to, at the prices charged.
  subtotal: number;
  // What was charged, with which surcharge.
  total: number;
  surcharge: number;
  today: { surcharge: number; roundMultiple: number };
}

const isExplained = ({ subtotal, total, surcharge, today }: OfflineCharge): boolean => {
  const { total: exact } = chargeTotal(subtotal, surcharge, 0);
  const extra = toCents(total) - toCents(exact);
  return extra >= 0 && extra < toCents(Math.max(today.roundMultiple, paramCatalog.round.initial));
};

export const totalMismatch = (charge: OfflineCharge): AnomalyData<"offlineTotal"> | null => {
  const { subtotal, total: charged, surcharge, today } = charge;
  const { total: expected } = chargeTotal(subtotal, today.surcharge, today.roundMultiple);
  if (toCents(charged) === toCents(expected) && surcharge === today.surcharge) return null;
  return {
    ...{ charged, expected, surcharge, surchargeToday: today.surcharge },
    isExplained: isExplained(charge),
  };
};
