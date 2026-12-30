// RF-VE-10 RNF-08: a code taken off its product: at once on screen and saved, with «Deshacer», which puts it back once the
// first save has ended, so it never arrives before it.
import { HttpError } from "@lib/http/HttpError";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { barcodeGroups } from "../BarcodeText/barcodeGroups";
import { saveBarcodeRemoved } from "./productEditsApi";
import { saveProductChange } from "./saveProductChange";

export interface RemoveBarcode {
  product: { id: string; name: string };
  code: string;
  // On screen: without the code, and as it was; putBack returns what leaves the screen as it found it.
  hide: () => void;
  putBack: () => () => void;
}

// «Deshacer» of a code the product no longer has: the screen goes back to what it has, and says so.
const settleGone =
  (undoPutBack: () => void) =>
  (error: unknown): boolean => {
    if (!(error instanceof HttpError && error.status === 409)) return false;
    undoPutBack();
    const text =
      "No se pudo deshacer: el producto ya no tiene ese código. Escanealo de nuevo para ponérselo.";
    showToast({ text, icon: "circle-alert" });
    return true;
  };

export const removeBarcode = ({ product, code, hide, putBack }: RemoveBarcode): void => {
  const save = (isRemoved: boolean, settle?: (error: unknown) => boolean): Promise<void> =>
    saveProductChange(
      "el cambio del código de barras",
      () => saveBarcodeRemoved(product.id, code, isRemoved),
      { settle },
    );
  hide();
  const removed = save(true);
  showToast({
    text: `Se quitó el código ${barcodeGroups(code).join(" ")} de «${product.name}»`,
    isOk: true,
    onUndo: () => {
      const undoPutBack = putBack();
      void removed.then(() => save(false, settleGone(undoPutBack)));
    },
  });
};
