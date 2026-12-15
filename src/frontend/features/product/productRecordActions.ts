import type { ProductFile, StockPlace, WriteOff } from "@shared/catalog/types";
import type { Product } from "@shared/sell/types";
import type { ProductRecord } from "./createProductRecord";

export interface ProductRecordActions {
  savePlace: (place: StockPlace) => void;
  // A write-off takes the units out of the stock; «Deshacer» puts them back (RF-IN-08).
  writeOff: (writeOff: WriteOff, isUndo: boolean) => void;
  // «Asociar otro código»: the code read joins the product's (RF-VE-10); the previous one, «Deshacer».
  saveBarcode: (code: string | null) => void;
  savePhoto: (photoUrl: string | null) => void;
}

const patchFile = (store: ProductRecord, patch: Partial<ProductFile>): void => {
  store.file.value = { ...store.file.value, ...patch };
};

const patchFileProduct = (store: ProductRecord, patch: Partial<Product>): void =>
  patchFile(store, { product: { ...store.file.value.product, ...patch } });

// The code just associated, while «Deshacer» can take it back.
let lastAdded: string | null = null;

const saveBarcode = (store: ProductRecord, code: string | null): void => {
  const { barcodes } = store.file.value;
  if (lastAdded && code !== lastAdded) {
    patchFile(store, { barcodes: barcodes.filter((each) => each.code !== lastAdded) });
    lastAdded = null;
  } else if (code && !barcodes.some((each) => each.code === code)) {
    patchFile(store, { barcodes: [...barcodes, { code, isFromList: false }] });
    lastAdded = code;
  }
  patchFileProduct(store, { barcode: code });
};

export const productRecordActions = (store: ProductRecord): ProductRecordActions => ({
  savePlace: (place) => patchFile(store, place),
  writeOff: ({ quantity }, isUndo) => {
    const { stock } = store.file.value.product;
    patchFileProduct(store, { stock: (stock ?? 0) + (isUndo ? quantity : -quantity) });
  },
  saveBarcode: (code) => saveBarcode(store, code),
  savePhoto: (photoUrl) => patchFileProduct(store, { photoUrl }),
});
