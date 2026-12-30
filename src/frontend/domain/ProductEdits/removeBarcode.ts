// RF-VE-10 RNF-08: a code taken off its product: at once on screen and saved, with «Deshacer», which puts it back once the
// first save has ended, so it never arrives before it.
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { barcodeGroups } from "../BarcodeText/barcodeGroups";
import { saveBarcodeRemoved } from "./productEditsApi";
import { saveProductChange } from "./saveProductChange";

export interface RemoveBarcode {
  product: { id: string; name: string };
  code: string;
  // On screen: without the code, and as it was.
  hide: () => void;
  putBack: () => void;
}

export const removeBarcode = ({ product, code, hide, putBack }: RemoveBarcode): void => {
  const save = (isRemoved: boolean): Promise<void> =>
    saveProductChange("el cambio del código de barras", () =>
      saveBarcodeRemoved(product.id, code, isRemoved),
    );
  hide();
  const removed = save(true);
  showToast({
    text: `Se quitó el código ${barcodeGroups(code).join(" ")} de «${product.name}»`,
    isOk: true,
    onUndo: () => {
      putBack();
      void removed.then(() => save(false));
    },
  });
};
