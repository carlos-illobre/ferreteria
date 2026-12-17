// CU-11 RF-IN-04 RF-IN-08 RF-VE-10 RF-GE-02
import { saveOrRetry } from "@lib/ui/Toast/saveOrRetry";
import { productEdits, type ProductEdits } from "@domain/ProductEdits/productEdits";
import type { StockPlace, WriteOff } from "@shared/catalog/types";
import type { Product } from "@shared/sell/types";
import { saveBarcode } from "./api";
import type { Count } from "./createCount";
import { saveCounted } from "./saveCounted";
import { typeKey } from "./typeKey";

export interface CountActions {
  // A product found, scanned or suggested: it is counted from zero.
  open: (product: Product) => void;
  press: (key: string) => void;
  save: () => void;
  savePlace: (productId: string, place: StockPlace) => void;
  // A write-off takes the units out of the stock; «Deshacer» puts them back (RF-IN-08).
  writeOff: (writeOff: WriteOff, isUndo: boolean) => void;
  saveBarcode: (productId: string, code: string | null) => void;
  savePhoto: (productId: string, photoUrl: string | null) => void;
}

const press = (store: Count, key: string): void => {
  store.typed.value = typeKey(store.typed.value, key, store.step.value !== null);
};

// RF-VE-10: the code read stays with the product; the notice stays until «Reintentar» saves it (RF-GE-02).
const saveBarcodeOf =
  (edits: ProductEdits): CountActions["saveBarcode"] =>
  (productId, code) => {
    edits.saveBarcode(productId, code);
    void saveOrRetry(() => saveBarcode(productId, code), {
      text: "No se pudo guardar el código de barras",
      retriedText: "Se guardó el código de barras",
    });
  };

export const countActions = (store: Count): CountActions => {
  // The place, the write-off and the photo live only in the screen until Ficha de producto saves them (CU-08).
  const edits = productEdits(store.products);
  const writeOff = ({ productId, quantity }: WriteOff, isUndo: boolean): void => {
    const stock = store.products.value.find(({ id }) => id === productId)?.stock ?? 0;
    edits.patch(productId, { stock: stock + (isUndo ? quantity : -quantity) });
  };
  return {
    open: (product) => {
      store.productId.value = product.id;
      store.typed.value = "";
    },
    press: (key) => press(store, key),
    save: () => saveCounted(store, edits.patch),
    savePlace: (productId, place) => (store.places.value = { ...store.places.value, [productId]: place }),
    writeOff,
    saveBarcode: saveBarcodeOf(edits),
    savePhoto: edits.savePhoto,
  };
};
