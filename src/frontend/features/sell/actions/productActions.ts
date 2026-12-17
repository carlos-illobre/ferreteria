// CU-06 RF-VE-10 RF-IN-11 RF-GE-02: a product's barcode or photo changed during the sale: shown at once in the
// device's catalog and saved; the notice stays until «Reintentar» saves it. The same as features/catalog/
// catalogActions.ts.
import { productEdits } from "@domain/ProductEdits/productEdits";
import { saveOrRetry } from "@lib/ui/Toast/saveOrRetry";
import type { CatalogRow } from "@shared/catalog/types";
import { saveBarcode, savePhoto } from "../api";
import type { Sell } from "../createSell";
import { sellPhotoKeeper } from "../sellPhotoKeeper";

export interface ProductActions {
  // RF-VE-10: a barcode read stays with the product (null: back to none, «Deshacer»).
  saveBarcode: (productId: string, barcode: string | null) => void;
  // RF-IN-11: a new photo of the product (null: back to none, «Deshacer»).
  savePhoto: (productId: string, photoUrl: string | null) => void;
}

const saveProduct = (what: string, save: () => Promise<unknown>): Promise<void> =>
  saveOrRetry(save, { text: `No se pudo guardar ${what}`, retriedText: `Se guardó ${what}` });

// The image of the photo before is kept for «Deshacer»; the saves go one after the other, so «Deshacer» never
// reaches the server before the photo it undoes.
const photoSaver = (sell: Sell): ProductActions["savePhoto"] => {
  const photos = sellPhotoKeeper();
  let queue = Promise.resolve();
  return (productId, photoUrl) => {
    const before = sell.products.value.find(({ id }) => id === productId)?.photoUrl ?? null;
    photos.keep(before);
    const change: Partial<CatalogRow> = { photoUrl, thumbUrl: photoUrl };
    productEdits(sell.products).patch(productId, change);
    queue = queue.then(() =>
      saveProduct("la foto", async () => {
        await photos.kept(before);
        return savePhoto(productId, photoUrl === null ? null : await photos.imageOf(photoUrl));
      }),
    );
  };
};

export const productActions = (sell: Sell): ProductActions => {
  const edits = productEdits(sell.products);
  return {
    saveBarcode: (productId, barcode) => {
      edits.saveBarcode(productId, barcode);
      void saveProduct("el código de barras", () => saveBarcode(productId, barcode));
    },
    savePhoto: photoSaver(sell),
  };
};
