// CU-06 RF-VE-10 RF-IN-11 RF-GE-02: what Productos does.
import { productEdits } from "@domain/ProductEdits/productEdits";
import { saveMarkup } from "@domain/ProductEdits/productEditsApi";
import { saveProductChange } from "@domain/ProductEdits/saveProductChange";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import type { Product } from "@shared/sell/types";
import type { Catalog } from "./createCatalog";
import type { StockFilter } from "./filterProducts";

export interface CatalogActions {
  // RF-VE-10: a barcode read stays with the product (null: back to none, «Deshacer»).
  saveBarcode: (productId: string, barcode: string | null) => void;
  // RF-VE-10: one of its codes taken off, with «Deshacer».
  removeBarcode: (product: Product, code: string) => void;
  // RF-IN-11: a new photo of the product (null: back to none, «Deshacer»).
  savePhoto: (productId: string, photoUrl: string | null) => void;
  // RF-PR-02: the % chosen is remembered for the product's next sale.
  setMarkup: (productId: string, markup: number) => void;
  // A row chosen: the side card pops in with this product.
  open: (productId: string) => void;
  pickStock: (stock: StockFilter) => void;
  pickSupplier: (supplier: string | null) => void;
  // A product read by the camera: in the side card on the computer, in its page on the phone.
  showFound: (product: Product, isPhone: boolean) => void;
}

export const catalogActions = (catalog: Catalog): CatalogActions => {
  const { saveBarcode, removeBarcode, savePhoto } = productEdits(catalog.products);
  return {
    saveBarcode,
    removeBarcode,
    savePhoto,
    setMarkup: (productId, markup) => {
      catalog.markups.value = { ...catalog.markups.value, [productId]: markup };
      void saveProductChange("el porcentaje", () => saveMarkup(productId, markup));
    },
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
  };
};
