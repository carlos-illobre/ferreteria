import type { Signal } from "@preact/signals";
import type { Product } from "@shared/sell/types";

export interface ProductEdits {
  patch: (productId: string, patch: Partial<Product>) => void;
  // RF-VE-10: a barcode read stays with the product (null: back to none, «Deshacer»).
  saveBarcode: (productId: string, barcode: string | null) => void;
  // A new photo of the product (null: back to none, «Deshacer»).
  savePhoto: (productId: string, photoUrl: string | null) => void;
}

// What a screen changes of a product in its list without leaving it (CU-06, CU-11, RF-VE-10). `save`
// sends the changed product to the backend; without it the change only lives in the screen.
// Replaces patchProduct + saveBarcode/savePhoto of features/catalog/catalogActions.ts (no save: the
// barcode and photo were not persisted, a gap step 3 may close by passing save), features/count/
// patchProduct.ts + countActions.ts (no save) and features/sell/actions/productActions.ts (save:
// saveProduct of sell/api.ts). features/product/productActions.ts patches one ProductFile, not a list.
export const productEdits = (
  products: Signal<Product[]>,
  save?: (product: Product) => unknown,
): ProductEdits => {
  const patch = (productId: string, change: Partial<Product>): void => {
    products.value = products.value.map((product) => {
      if (product.id !== productId) return product;
      const changed = { ...product, ...change };
      void save?.(changed);
      return changed;
    });
  };
  return {
    patch,
    saveBarcode: (productId, barcode) => patch(productId, { barcode }),
    savePhoto: (productId, photoUrl) => patch(productId, { photoUrl }),
  };
};
