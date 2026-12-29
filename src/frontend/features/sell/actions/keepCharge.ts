// CU-25 RF-SC-07 RF-SC-08 RF-SC-11 (ADR-0060 §1): the sale is written on this device before it says «Cobrado», and goes to the
// server once its «Deshacer» is over. false: nothing was kept, and the sale stays on the screen.
import { soldHere } from "@domain/DeviceCatalog/soldHere";
import { offlineSales } from "@domain/Offline/offlineSales";
import { offlineSwitch } from "@domain/Offline/offlineSwitch";
import { serverContact } from "@domain/Offline/serverContact";
import { hoursGone } from "@domain/Offline/hoursGone";
import { sendWithUndo } from "@modules/ui-kit/client/ui/Toast/sendWithUndo";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import type { Sell } from "../createSell";
import { chargeTexts } from "./chargeTexts";
import { freeScreen } from "./freeScreen";
import { refuseCharge } from "./refuseCharge";
import { isStillIt, sayItChanged, type TakenSale } from "./takenSale";

// null: this device may go on.
const pastLimit = (): string | null => {
  if (serverContact.isUnknown()) return "No sabemos desde cuándo no hay internet";
  const hours = offlineSwitch.hours();
  return serverContact.isTooLong(hours) ? `${hoursGone(hours)} sin internet` : null;
};

export const keepCharge = async (store: Sell, taken: TakenSale): Promise<boolean> => {
  const { sale, surcharge, total, failed } = taken;
  const why = pastLimit();
  if (why !== null) return refuseCharge(`${why}: anotala en papel`);
  const id = crypto.randomUUID();
  if (!(await offlineSales.add(id, { ...sale, surcharge, total })))
    return refuseCharge("No se pudo guardar: anotala en papel");
  // It changed while it was written. One that already went stays charged.
  if (!isStillIt(store, taken) && (await offlineSales.undo(id))) {
    sayItChanged();
    return false;
  }
  const putBack = freeScreen(store);
  soldHere(sale.lines, 1);
  const { toast, ...texts } = chargeTexts(failed);
  const { undoneText, ...charged } = toast;
  // Whether it was undone is known only now, so the toast does not say it by itself.
  const undo = async (): Promise<void> => {
    if (!(await offlineSales.undo(id)))
      return void refuseCharge("Esa venta ya se mandó: anulala en Ventas del día");
    soldHere(sale.lines, -1);
    putBack();
    showToast({ text: undoneText, icon: "undo-2" });
  };
  // It is on the disk: sending it never fails, it only waits.
  sendWithUndo({ ...texts, toast: charged, send: () => offlineSales.finish(id), undo: () => void undo() });
  return true;
};
