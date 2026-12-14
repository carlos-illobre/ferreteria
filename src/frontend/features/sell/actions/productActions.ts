import type { Product } from "@shared/sell/types";
import { saveProduct } from "../api";
import type { SellStore } from "../createSellStore";

export interface ProductActions {
  // RF-VE-10: a barcode read during the sale stays with the product (null: back to none, «Deshacer»).
  saveBarcode: (productId: string, barcode: string | null) => void;
  // A new photo of the product (null: back to none, «Deshacer»).
  savePhoto: (productId: string, photoUrl: string | null) => void;
}

const patchProduct = (store: SellStore, id: string, patch: Partial<Product>): void => {
  store.products.value = store.products.value.map((product) => {
    if (product.id !== id) return product;
    const changed = { ...product, ...patch };
    void saveProduct(changed);
    return changed;
  });
};

// What the seller updates of a product without leaving the sale (CU-06, RF-VE-10).
export const productActions = (store: SellStore): ProductActions => ({
  saveBarcode: (productId, barcode) => patchProduct(store, productId, { barcode }),
  savePhoto: (productId, photoUrl) => patchProduct(store, productId, { photoUrl }),
});
