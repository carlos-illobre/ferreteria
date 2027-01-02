// CU-08 RF-IN-06 RF-IN-07 RF-IN-08 RF-PR-02 RF-VE-10 RF-IN-11 RF-GE-02: what a product's own screen saves. Each change
// shows at once; a save that fails keeps it on screen, with «Reintentar».
import { associateBarcode } from "@domain/ProductEdits/associateBarcode";
import { changeSaleUnit } from "@domain/ProductEdits/changeSaleUnit";
import { photoSaver } from "@domain/ProductEdits/photoSaver";
import { saveMarkup, saveStockPlace } from "@domain/ProductEdits/productEditsApi";
import { removeBarcode } from "@domain/ProductEdits/removeBarcode";
import { saveProductChange } from "@domain/ProductEdits/saveProductChange";
import { sendWriteOff } from "@domain/ProductEdits/sendWriteOff";
import { unitLabel } from "@domain/StockLabel/unitLabel";
import type { ProductBarcode, ProductFile, StockPlace, WriteOff } from "@shared/catalog/types";
import { productUnits } from "@shared/sell/productUnits";
import type { Product } from "@shared/sell/types";
import { type ChosenUnit, unitPatch } from "@shared/sell/unitPatch";
import { barcodesAfter } from "./barcodesAfter";
import type { ProductRecord } from "./createProductRecord";

export interface ProductRecordActions {
  // RF-PR-02: the % chosen is remembered for the product's next sale.
  setMarkup: (markup: number) => void;
  savePlace: (place: StockPlace) => void;
  // RF-VE-18: what it is sold by.
  chooseUnit: (chosen: ChosenUnit) => void;
  // A write-off takes the units out of the stock; «Deshacer» puts them back (RF-IN-08).
  writeOff: (writeOff: WriteOff) => void;
  // «Asociar otro código»: the code read joins the product's (RF-VE-10); returns its «Deshacer».
  saveBarcode: (code: string) => () => void;
  // RF-VE-10: one of its codes taken off, with «Deshacer».
  removeBarcode: (code: string) => void;
  savePhoto: (photoUrl: string | null) => void;
}

const patchFile = (store: ProductRecord, patch: Partial<ProductFile>): void => {
  store.file.value = { ...store.file.value, ...patch };
};

const patchFileProduct = (store: ProductRecord, patch: Partial<Product>): void =>
  patchFile(store, { product: { ...store.file.value.product, ...patch } });

const moveStock = (store: ProductRecord, quantity: number): void =>
  patchFileProduct(store, { stock: (store.file.value.product.stock ?? 0) + quantity });

// RF-IN-08, ADR-0027 §3: sent 5 s later; «Deshacer» drops it before it goes.
const writeOff = (store: ProductRecord, sent: WriteOff): void => {
  moveStock(store, -sent.quantity);
  const { product } = store.file.value;
  const unit = unitLabel(product);
  sendWriteOff({
    writeOff: { ...sent, unit: product.unit },
    unit,
    undo: () => moveStock(store, sent.quantity),
  });
};

// RF-VE-18: the prices, the stock and the minimum, in the new unit.
const chooseUnit = (store: ProductRecord, to: ChosenUnit): void =>
  void changeSaleUnit({
    ...{ product: store.file.value.product, to },
    show: (now) => {
      const { product, minStock } = store.file.value;
      const min = minStock === null ? null : Math.round(minStock * productUnits(product, now) * 1000) / 1000;
      patchFile(store, { minStock: min, product: { ...product, ...unitPatch(product, now) } });
    },
  });

// RF-VE-10: the product shows the code associated; undone, the one before.
const barcodeSaver =
  (store: ProductRecord): ProductRecordActions["saveBarcode"] =>
  (code) => {
    const { id, barcode: before } = store.file.value.product;
    const show = (shown: string | null): void => {
      patchFile(store, { barcodes: barcodesAfter(store.file.value.barcodes, shown) });
      patchFileProduct(store, { barcode: shown });
    };
    show(code);
    const undo = associateBarcode({ productId: id, code, before });
    return () => {
      show(before);
      undo();
    };
  };

const barcodeRemover =
  (store: ProductRecord): ProductRecordActions["removeBarcode"] =>
  (code) => {
    const { barcodes, product } = store.file.value;
    const left = barcodes.filter((each) => each.code !== code);
    const show = (codes: ProductBarcode[], barcode: string | null): void => {
      patchFile(store, { barcodes: codes });
      patchFileProduct(store, { barcode });
    };
    const shown = product.barcode === code ? (left[0]?.code ?? null) : product.barcode;
    removeBarcode({
      product,
      code,
      hide: () => show(left, shown),
      putBack: () => {
        const { barcodes: now, product: shownNow } = store.file.value;
        show(barcodes, product.barcode);
        return () => show(now, shownNow.barcode);
      },
    });
  };

// RF-IN-11: the image of the photo before is kept for «Deshacer» (photoSaver).
const photoChanger = (store: ProductRecord): ProductRecordActions["savePhoto"] => {
  const savePhoto = photoSaver();
  return (photoUrl) => {
    const { id, photoUrl: before } = store.file.value.product;
    patchFileProduct(store, { photoUrl });
    savePhoto({ productId: id, before, photoUrl });
  };
};

export const productRecordActions = (store: ProductRecord): ProductRecordActions => ({
  setMarkup: (markup) => {
    store.markup.value = markup;
    void saveProductChange("el porcentaje", () => saveMarkup(store.file.value.product.id, markup));
  },
  chooseUnit: (chosen) => chooseUnit(store, chosen),
  savePlace: (place) => {
    const { id, unit } = store.file.value.product;
    patchFile(store, place);
    void saveProductChange("la ubicación y el mínimo", () => saveStockPlace(id, place, unit));
  },
  writeOff: (sent) => writeOff(store, sent),
  saveBarcode: barcodeSaver(store),
  removeBarcode: barcodeRemover(store),
  savePhoto: photoChanger(store),
});
