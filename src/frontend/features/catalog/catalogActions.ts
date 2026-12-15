import { showToast } from "@lib/ui/index";
import { productEdits, type ProductEdits } from "@domain/ProductEdits/productEdits";
import type { Product } from "@shared/sell/types";
import { saveProduct } from "./api";
import type { Catalog } from "./createCatalog";
import type { StockFilter } from "./filterProducts";

export interface CatalogActions extends Pick<ProductEdits, "saveBarcode" | "savePhoto"> {
  setMarkup: (productId: string, markup: number) => void;
  // A row chosen: the side card pops in with this product.
  open: (productId: string) => void;
  pickStock: (stock: StockFilter) => void;
  pickSupplier: (supplier: string | null) => void;
  // A product read by the camera: in the side card on the computer, in its page on the phone.
  showFound: (product: Product, isPhone: boolean) => void;
}

export const catalogActions = (catalog: Catalog): CatalogActions => {
  const { saveBarcode, savePhoto } = productEdits(catalog.products, saveProduct);
  return {
    saveBarcode,
    savePhoto,
    setMarkup: (productId, markup) => {
      catalog.markups.value = { ...catalog.markups.value, [productId]: markup };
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
