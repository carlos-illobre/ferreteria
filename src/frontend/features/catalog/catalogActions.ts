import { viewTransition } from "@lib/motion/viewTransition";
import { showToast } from "@lib/ui/index";
import type { Product } from "@shared/sell/types";
import type { Catalog } from "./createCatalog";
import { refilter } from "./createCatalog";
import type { StockFilter } from "./filterProducts";

export interface CatalogActions {
  setMarkup: (productId: string, markup: number) => void;
  saveBarcode: (productId: string, barcode: string | null) => void;
  // A new photo of the product (null: back to none, «Deshacer»).
  savePhoto: (productId: string, photoUrl: string | null) => void;
  // A row chosen: its name flies to the side card, which turns into this product's.
  open: (productId: string, row: Element) => void;
  pickStock: (stock: StockFilter) => void;
  pickSupplier: (supplier: string | null) => void;
  // A product read by the camera: in the side card on the computer, in its page on the phone.
  showFound: (product: Product, isPhone: boolean) => void;
}

const patchProduct = (catalog: Catalog, id: string, patch: Partial<Product>): void => {
  catalog.products.value = catalog.products.value.map((product) =>
    product.id === id ? { ...product, ...patch } : product,
  );
};

export const catalogActions = (catalog: Catalog): CatalogActions => ({
  setMarkup: (productId, markup) => {
    catalog.markups.value = { ...catalog.markups.value, [productId]: markup };
  },
  saveBarcode: (productId, barcode) => patchProduct(catalog, productId, { barcode }),
  savePhoto: (productId, photoUrl) => patchProduct(catalog, productId, { photoUrl }),
  open: (productId, row) => {
    if (productId === catalog.openId.value) return;
    const morph = {
      from: () => row.querySelector("[data-row-name]"),
      to: () => document.querySelector("[data-product-name]"),
    };
    viewTransition(() => (catalog.openId.value = productId), { types: ["side"], morph });
  },
  pickStock: (stock) => refilter(() => (catalog.stock.value = stock)),
  pickSupplier: (supplier) => refilter(() => (catalog.supplier.value = supplier)),
  showFound: (product, isPhone) => {
    catalog.openId.value = product.id;
    if (isPhone) return void (catalog.pageId.value = product.id);
    showToast({ text: `Se escaneó «${product.name}»`, icon: "scan-barcode" });
  },
});
