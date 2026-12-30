// CU-06 CU-11 RF-VE-10 RF-IN-11 RF-GE-02: what a screen changes of a product in its list without leaving it
// (Productos, Vender, Inventario, Pedidos): shown at once in the device's catalog and saved. Ficha de producto
// changes one ProductFile (features/product/productRecordActions.ts) with the same saves.
import type { Signal } from "@preact/signals";
import type { CatalogRow } from "@shared/catalog/types";
import type { Product } from "@shared/sell/types";
import { codesOf } from "../BarcodeText/codesOf";
import { photoSaver } from "./photoSaver";
import { saveBarcode } from "./productEditsApi";
import { removeBarcode } from "./removeBarcode";
import { saveProductChange } from "./saveProductChange";

// A row of the catalog keeps every code of the product, the one shown first.
type ProductPatch = Partial<Product> & { barcodes?: string[] };

export interface ProductEdits {
  // Only on screen: the next sync of the catalog brings the server's row.
  patch: (productId: string, patch: ProductPatch) => void;
  // RF-VE-10: a barcode read stays with the product (null: back to none, «Deshacer»).
  saveBarcode: (productId: string, barcode: string | null) => void;
  // RF-VE-10: one of its codes taken off, with «Deshacer».
  removeBarcode: (product: Product, code: string) => void;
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
    saveBarcode: (productId, barcode) => {
      const codes = products.value.filter(({ id }) => id === productId).flatMap(codesOf);
      const others = codes.filter((each) => each !== barcode);
      patch(productId, { barcode, barcodes: barcode === null ? [] : [barcode, ...others] });
      void saveProductChange("el código de barras", () => saveBarcode(productId, barcode));
    },
    removeBarcode: (product, code) => {
      const barcodes = codesOf(product);
      const show = (codes: string[]): void =>
        patch(product.id, { barcode: codes[0] ?? null, barcodes: codes });
      const hide = (): void => show(barcodes.filter((each) => each !== code));
      removeBarcode({ product, code, hide, putBack: () => show(barcodes) });
    },
    savePhoto: (productId, photoUrl) => {
      const before = products.value.find(({ id }) => id === productId)?.photoUrl ?? null;
      const change: Partial<CatalogRow> = { photoUrl, thumbUrl: photoUrl };
      patch(productId, change);
      savePhoto({ productId, before, photoUrl });
    },
  };
};
