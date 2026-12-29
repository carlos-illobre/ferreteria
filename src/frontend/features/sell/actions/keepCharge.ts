// CU-25 RF-SC-07 RF-SC-08 RF-SC-11 (ADR-0060 §1): the sale is written on this device before it says «Cobrado», and goes to the
// server once its «Deshacer» is over. false: nothing was kept, and the sale stays on the screen.
import { soldHere } from "@domain/DeviceCatalog/soldHere";
import { offlineHours } from "@domain/Offline/offlineHours";
import { offlineSales, type OfflineSale } from "@domain/Offline/offlineSales";
import { serverContact } from "@domain/Offline/serverContact";
import { sendWithUndo } from "@modules/ui-kit/client/ui/Toast/sendWithUndo";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import type { ChargeSale } from "@shared/sell/types";
import type { Sell } from "../createSell";
import { chargeTexts, type FailedCharge } from "./chargeTexts";
import { freeScreen } from "./freeScreen";

const refuse = (text: string): false => {
  showToast({ text, icon: "circle-alert" });
  return false;
};

const saleOf = (store: Sell, sale: ChargeSale): OfflineSale => ({
  ...sale,
  surcharge: store.payment.value.surcharge,
  total: store.total.value,
});

export const keepCharge = async (store: Sell, sale: ChargeSale, failed: FailedCharge): Promise<boolean> => {
  if (serverContact.isTooLong(offlineHours)) return refuse("Pasaron 12 horas sin internet: anotala en papel");
  const id = crypto.randomUUID();
  if (!(await offlineSales.add(id, saleOf(store, sale))))
    return refuse("No se pudo guardar: anotala en papel");
  const putBack = freeScreen(store);
  soldHere(sale.lines, 1);
  const { toast, ...texts } = chargeTexts(failed);
  const { undoneText, ...charged } = toast;
  // Whether it was undone is known only now, so the toast does not say it by itself.
  const undo = async (): Promise<void> => {
    if (!(await offlineSales.undo(id)))
      return void refuse("Esa venta ya se mandó: anulala en Ventas del día");
    soldHere(sale.lines, -1);
    putBack();
    showToast({ text: undoneText, icon: "undo-2" });
  };
  // It is on the disk: sending it never fails, it only waits.
  sendWithUndo({ ...texts, toast: charged, send: () => offlineSales.finish(id), undo: () => void undo() });
  return true;
};
