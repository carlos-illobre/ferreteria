// CU-09 step 5: what «Cobrar» says, and why it cannot be touched: a line without price (RF-PR-03), or, in a cut, the account,
// which needs internet (RF-SC-01).
import { pendingText, shortPendingText } from "./pendingText";

export interface ChargeFacts {
  // How many lines have no price.
  pending: number;
  isAccountInCut: boolean;
  // The phone bar's, next to the total.
  isShort?: boolean | undefined;
  // «Cobrar $ 95.000 · Efectivo».
  full: string;
}

const longLabel = ({ pending, isAccountInCut, full }: ChargeFacts): string => {
  if (pending > 0) return pendingText(pending);
  return isAccountInCut ? "Cuenta corriente: necesita internet" : full;
};
const shortLabel = ({ pending, isAccountInCut }: ChargeFacts): string => {
  if (pending > 0) return shortPendingText(pending);
  return isAccountInCut ? "Necesita internet" : "Cobrar";
};

export const chargeLabel = (facts: ChargeFacts): string => (facts.isShort ? shortLabel : longLabel)(facts);
