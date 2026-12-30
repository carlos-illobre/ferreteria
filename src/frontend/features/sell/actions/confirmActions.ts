// CU-09 RF-VE-15: asking before charging.
import { chargeAsk } from "@domain/ChargeAsk/chargeAsk";
import { isCutHere } from "@domain/Offline/isCutHere";
import type { Sell } from "../createSell";
import { isStillIt, type TakenSale } from "./takenSale";

export interface ConfirmActions {
  // «Cobrar» was pressed: it asks before, if the person has it so.
  askOrCharge: () => Promise<void>;
  // What the window showed: only that is charged.
  confirmCharge: (shown: TakenSale) => Promise<void>;
}

// As the button that opened it: not with a price missing, nor on account in a cut that came meanwhile (RF-SC-01).
const canGo = (store: Sell): boolean =>
  store.pendingCount.value === 0 && !(store.paymentId.value === "account" && isCutHere());

// If the sale is another one by now, the window stays open with the new figures, to be confirmed again. Confirmed, it closes at
// once: there is no «Volver» from a charge on its way. If the server has other prices, or the sale changed meanwhile, it
// opens again with what there is now; anything else that stops it says why in its own notice, over the sale.
const confirmCharge = async (store: Sell, shown: TakenSale, charge: () => Promise<void>): Promise<void> => {
  if (!canGo(store)) return void (store.isAsking.value = false);
  if (!isStillIt(store, shown)) return;
  store.isAsking.value = false;
  await charge();
  store.isAskingAgain.value = store.lines.value.length > 0 && !isStillIt(store, shown);
  store.isAsking.value = store.isAskingAgain.value;
};

export const confirmActions = (store: Sell, charge: () => Promise<void>): ConfirmActions => ({
  askOrCharge: async () => {
    if (!chargeAsk.isOn()) return charge();
    if (store.isCharging.value) return;
    store.isAskingAgain.value = false;
    store.isAsking.value = true;
  },
  confirmCharge: (shown) => confirmCharge(store, shown, charge),
});
