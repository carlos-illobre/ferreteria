// CU-09 step 5, RF-GE-14: why «Cobrar» can do nothing yet: nothing to sell, or what its label says is missing. Null: it can.
import { type ChargeFacts, chargeLabel } from "./chargeLabel";

export interface ChargeStopFacts extends Omit<ChargeFacts, "isShort"> {
  isEmpty: boolean;
}

export const chargeStop = ({ isEmpty, ...facts }: ChargeStopFacts): string | null => {
  if (isEmpty) return "Primero buscá o escaneá un producto.";
  return facts.pending > 0 || facts.isAccountInCut ? `${chargeLabel(facts)}.` : null;
};
