import { showToast } from "@lib/ui/index";
import type { Product } from "@shared/sell/types";
import { saveProduct } from "./api";
import type { Catalog } from "./createCatalog";
import type { StockFilter } from "./filterProducts";

export interface CatalogActions {
  setMarkup: (productId: string, markup: number) => void;
  saveBarcode: (productId: string, barcode: string | null) => void;
  // A new photo of the product (null: back to none, «Deshacer»).
  savePhoto: (productId: string, photoUrl: string | null) => void;
  // A row chosen: the side card pops in with this product.
  open: (productId: string) => void;
  pickStock: (stock: StockFilter) => void;
  pickSupplier: (supplier: string | null) => void;
  // A product read by the camera: in the side card on the computer, in its page on the phone.
  showFound: (product: Product, isPhone: boolean) => void;
}

const patchProduct = (catalog: Catalog, id: string, patch: Partial<Product>): void => {
  catalog.products.value = catalog.products.value.map((product) => {
    if (product.id !== id) return product;
    const changed = { ...product, ...patch };
    void saveProduct(changed);
    return changed;
  });
};

export const catalogActions = (catalog: Catalog): CatalogActions => ({
  setMarkup: (productId, markup) => {
    catalog.markups.value = { ...catalog.markups.value, [productId]: markup };
  },
  saveBarcode: (productId, barcode) => patchProduct(catalog, productId, { barcode }),
  savePhoto: (productId, photoUrl) => patchProduct(catalog, productId, { photoUrl }),
  open: (productId) => {
    catalog.openId.value = productId;
  },
  pickStock: (stock) => {
    catalog.stock.value = stock;
  },
  pickSupplier: (supplier) => {
    catalog.supplier.value = supplier;
  },
  showFound: (product, isPhone) => {
    catalog.openId.value = product.id;
    if (isPhone) return void (catalog.pageId.value = product.id);
    showToast({ text: `Se escaneó «${product.name}»`, icon: "scan-barcode" });
  },
});
