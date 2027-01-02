// CU-08 RF-IN-06 RF-IN-07 RF-IN-08 RF-PR-02 RF-VE-10 RF-IN-11 RF-GE-02: what a product's own screen saves. Each change
// shows at once; a save that fails keeps it on screen, with «Reintentar».
import { associateBarcode } from "@domain/ProductEdits/associateBarcode";
import { changeSaleUnit } from "@domain/ProductEdits/changeSaleUnit";
import { photoSaver } from "@domain/ProductEdits/photoSaver";
import { saveMarkup, saveStockPlace } from "@domain/ProductEdits/productEditsApi";
import { removeBarcode } from "@domain/ProductEdits/removeBarcode";
import { withDoubt } from "@domain/ProductRow/markDoubted";
import { saveProductChange } from "@domain/ProductEdits/saveProductChange";
import { sendWriteOff } from "@domain/ProductEdits/sendWriteOff";
import { unitLabel } from "@domain/StockLabel/unitLabel";
import type { ProductBarcode, ProductFile, StockPlace, WriteOff } from "@shared/catalog/types";
import { placeNow } from "@shared/catalog/placeNow";
import type { Product } from "@shared/sell/types";
import { type ChosenUnit, unitPatch } from "@shared/sell/unitPatch";
import { barcodesAfter } from "./barcodesAfter";
import { withMin } from "./withMin";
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
  // RF-LP-24: its price is in doubt, or not any more: saved already.
  markDoubt: (isDoubted: boolean) => void;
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

type Amounts = Pick<ProductFile, "minStock"> & Pick<Product, "stock">;
const amountsOf = ({ minStock, product }: ProductFile): Amounts => ({ minStock, stock: product.stock });

// RF-VE-18: the prices, the stock and the minimum, in the new unit; taken back, the ones there were if they did not change meanwhile.
const chooseUnit = (store: ProductRecord, to: ChosenUnit): void => {
  let before = amountsOf(store.file.value);
  let after = before;
  const show = (now: ChosenUnit, isBack: boolean): void => {
    const { product } = store.file.value;
    const { minStock = null, ...patch } = unitPatch(withMin(store.file.value), now);
    const were = amountsOf(store.file.value);
    const converted: Amounts = { minStock, stock: patch.stock };
    const amountOf = (one: keyof Amounts): number | null =>
      isBack && were[one] === after[one] ? before[one] : converted[one];
    [before, after] = [were, { minStock: amountOf("minStock"), stock: amountOf("stock") }];
    patchFile(store, { minStock: after.minStock, product: { ...product, ...patch, stock: after.stock } });
  };
  void changeSaleUnit({ product: store.file.value.product, to, show });
};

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
    const { product } = store.file.value;
    const { location, minStock, unit = null } = place;
    // The minimum, in the unit its window showed, and shown in the one of now (RF-VE-18).
    patchFile(store, { location, minStock: placeNow(place, product).minStock });
    void saveProductChange("la ubicación y el mínimo", () =>
      saveStockPlace(product.id, { location, minStock }, unit),
    );
  },
  writeOff: (sent) => writeOff(store, sent),
  saveBarcode: barcodeSaver(store),
  removeBarcode: barcodeRemover(store),
  savePhoto: photoChanger(store),
  markDoubt: (isDoubted) => patchFile(store, { product: withDoubt(store.file.value.product, isDoubted) }),
});
