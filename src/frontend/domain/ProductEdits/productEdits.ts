// CU-06 CU-11 RF-VE-10 RF-IN-11 RF-GE-02: what a screen changes of a product in its list without leaving it
// (Productos, Vender, Inventario, Pedidos): shown at once in the device's catalog and saved. Ficha de producto
// changes one ProductFile (features/product/productRecordActions.ts) with the same saves.
import type { Signal } from "@preact/signals";
import type { CatalogRow } from "@shared/catalog/types";
import type { Product } from "@shared/sell/types";
import { barcodeEdits, type BarcodeEdits } from "./barcodeEdits";
import type { ProductPatch } from "./productPatch";
import { photoSaver } from "./photoSaver";

export interface ProductEdits extends BarcodeEdits {
  // Only on screen: the next sync of the catalog brings the server's row.
  patch: (productId: string, patch: ProductPatch) => void;
  // RF-IN-11: a new photo of the product, small too (null: back to none, «Deshacer»).
  savePhoto: (productId: string, photoUrl: string | null) => void;
}

// One per screen's store.
export const productEdits = (products: Signal<Product[]>): ProductEdits => {
  const patch = (productId: string, change: ProductPatch): void => {
    products.value = products.value.map((product) =>
      product.id === productId ? { ...product, ...change } : product,
    );
  };
  const savePhoto = photoSaver();
  return {
    patch,
    ...barcodeEdits(products, patch),
    savePhoto: (productId, photoUrl) => {
      const before = products.value.find(({ id }) => id === productId)?.photoUrl ?? null;
      const change: Partial<CatalogRow> = { photoUrl, thumbUrl: photoUrl };
      patch(productId, change);
      savePhoto({ productId, before, photoUrl });
    },
  };
};
