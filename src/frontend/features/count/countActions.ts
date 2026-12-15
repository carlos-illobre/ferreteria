import { productEdits } from "@domain/ProductEdits/productEdits";
import type { StockPlace, WriteOff } from "@shared/catalog/types";
import type { Product } from "@shared/sell/types";
import type { Count } from "./createCount";
import { saveCounted } from "./saveCounted";
import { typeKey } from "./typeKey";

export interface CountActions {
  // A product found, scanned or suggested: it is counted from zero.
  open: (product: Product) => void;
  press: (key: string) => void;
  save: () => Promise<void>;
  savePlace: (productId: string, place: StockPlace) => void;
  // A write-off takes the units out of the stock; «Deshacer» puts them back (RF-IN-08).
  writeOff: (writeOff: WriteOff, isUndo: boolean) => void;
  saveBarcode: (productId: string, code: string | null) => void;
  savePhoto: (productId: string, photoUrl: string | null) => void;
}

const press = (store: Count, key: string): void => {
  store.typed.value = typeKey(store.typed.value, key, store.step.value !== null);
};

export const countActions = (store: Count): CountActions => {
  // Only in the screen: the count's backend gets the stock, not the barcode or the photo.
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
    saveBarcode: edits.saveBarcode,
    savePhoto: edits.savePhoto,
  };
};
