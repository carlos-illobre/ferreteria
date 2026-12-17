// CU-06 RF-VE-10 RF-IN-11 RF-GE-02: what Productos does.
import { productEdits } from "@domain/ProductEdits/productEdits";
import { showFailure } from "@lib/ui/Toast/showFailure";
import { showToast } from "@lib/ui/Toast/showToast";
import type { CatalogRow } from "@shared/catalog/types";
import type { Product } from "@shared/sell/types";
import { saveBarcode, savePhoto } from "./api";
import type { Catalog } from "./createCatalog";
import type { StockFilter } from "./filterProducts";
import { photoKeeper } from "./photoKeeper";

export interface CatalogActions {
  // RF-VE-10: a barcode read stays with the product (null: back to none, «Deshacer»).
  saveBarcode: (productId: string, barcode: string | null) => void;
  // RF-IN-11: a new photo of the product (null: back to none, «Deshacer»).
  savePhoto: (productId: string, photoUrl: string | null) => void;
  setMarkup: (productId: string, markup: number) => void;
  // A row chosen: the side card pops in with this product.
  open: (productId: string) => void;
  pickStock: (stock: StockFilter) => void;
  pickSupplier: (supplier: string | null) => void;
  // A product read by the camera: in the side card on the computer, in its page on the phone.
  showFound: (product: Product, isPhone: boolean) => void;
}

const isSaved = (save: () => Promise<unknown>): Promise<boolean> =>
  save().then(
    () => true,
    () => false,
  );

// RF-GE-02, RF-GE-05: the product keeps the change on screen; the notice stays until «Reintentar» saves it.
const saveOrRetry = async (what: string, save: () => Promise<unknown>): Promise<void> => {
  if (await isSaved(save)) return;
  showFailure({
    text: `No se pudo guardar ${what}`,
    retriedText: `Se guardó ${what}`,
    onRetry: () => isSaved(save),
  });
};

// The list shows the new photo, small too, at once; the image of the one before is kept for «Deshacer». The
// saves go one after the other, so «Deshacer» never reaches the server before the photo it undoes.
const photoSaver = (catalog: Catalog): CatalogActions["savePhoto"] => {
  const photos = photoKeeper();
  let queue = Promise.resolve();
  return (productId, photoUrl) => {
    const before = catalog.products.value.find(({ id }) => id === productId)?.photoUrl ?? null;
    photos.keep(before);
    const change: Partial<CatalogRow> = { photoUrl, thumbUrl: photoUrl };
    productEdits(catalog.products).patch(productId, change);
    queue = queue.then(() =>
      saveOrRetry("la foto", async () => {
        await photos.kept(before);
        return savePhoto(productId, photoUrl === null ? null : await photos.imageOf(photoUrl));
      }),
    );
  };
};

export const catalogActions = (catalog: Catalog): CatalogActions => {
  const edits = productEdits(catalog.products);
  return {
    saveBarcode: (productId, barcode) => {
      edits.saveBarcode(productId, barcode);
      void saveOrRetry("el código de barras", () => saveBarcode(productId, barcode));
    },
    savePhoto: photoSaver(catalog),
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
