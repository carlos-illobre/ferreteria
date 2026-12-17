// CU-06 CU-11 RF-VE-10 RF-IN-11 RF-GE-02: what a screen changes of a product in its list without leaving it
// (Productos, Vender, Inventario, Pedidos): shown at once in the device's catalog and saved. Ficha de producto
// changes one ProductFile (features/product/productRecordActions.ts) with the same saves.
import type { Signal } from "@preact/signals";
import type { CatalogRow } from "@shared/catalog/types";
import type { Product } from "@shared/sell/types";
import { photoSaver } from "./photoSaver";
import { saveBarcode } from "./productEditsApi";
import { saveProductChange } from "./saveProductChange";

export interface ProductEdits {
  // Only on screen: the next sync of the catalog brings the server's row.
  patch: (productId: string, patch: Partial<Product>) => void;
  // RF-VE-10: a barcode read stays with the product (null: back to none, «Deshacer»).
  saveBarcode: (productId: string, barcode: string | null) => void;
  // RF-IN-11: a new photo of the product, small too (null: back to none, «Deshacer»).
  savePhoto: (productId: string, photoUrl: string | null) => void;
}

// One per screen's store.
export const productEdits = (products: Signal<Product[]>): ProductEdits => {
  const patch = (productId: string, change: Partial<Product>): void => {
    products.value = products.value.map((product) =>
      product.id === productId ? { ...product, ...change } : product,
    );
  };
  const savePhoto = photoSaver();
  return {
    patch,
    saveBarcode: (productId, barcode) => {
      patch(productId, { barcode });
      void saveProductChange("el código de barras", () => saveBarcode(productId, barcode));
    },
    savePhoto: (productId, photoUrl) => {
      const before = products.value.find(({ id }) => id === productId)?.photoUrl ?? null;
      const change: Partial<CatalogRow> = { photoUrl, thumbUrl: photoUrl };
      patch(productId, change);
      savePhoto({ productId, before, photoUrl });
    },
  };
};
