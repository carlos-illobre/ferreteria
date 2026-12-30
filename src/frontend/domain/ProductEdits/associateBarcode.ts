// RF-VE-10 RNF-08: a code read is saved as its product's. Returns its «Deshacer», which goes once the first save has ended: the
// code from before is the product's again, and the one read, if it had been taken off, is taken off again.
import { saveBarcode, saveBarcodeRemoved } from "./productEditsApi";
import { saveProductChange } from "./saveProductChange";

export interface AssociateBarcode {
  productId: string;
  code: string;
  // The one shown before; null: none.
  before: string | null;
}

const what = "el código de barras";

export const associateBarcode = ({ productId, code, before }: AssociateBarcode): (() => void) => {
  let wasRemoved = false;
  const saved = saveProductChange(what, async () => {
    ({ wasRemoved } = await saveBarcode(productId, code));
  });
  const undo = async (): Promise<void> => {
    if (wasRemoved) await saveBarcodeRemoved(productId, code, true);
    await saveBarcode(productId, before);
  };
  return () => void saved.then(() => saveProductChange(what, undo));
};
