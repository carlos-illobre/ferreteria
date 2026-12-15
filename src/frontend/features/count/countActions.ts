import { viewTransition, type Morph } from "@lib/motion/viewTransition";
import type { StockPlace, WriteOff } from "@shared/catalog/types";
import type { Product } from "@shared/sell/types";
import type { CountStore } from "./createCount";
import { patchProduct } from "./patchProduct";
import { saveCounted } from "./saveCounted";
import { typeKey } from "./typeKey";

export interface CountActions {
  // A product found, scanned or suggested: it is counted from zero. With `from`, that name flies into
  // the found card's (T6: added to the mockup's motion).
  open: (product: Product, from?: Element | null) => void;
  press: (key: string) => void;
  save: () => Promise<void>;
  savePlace: (productId: string, place: StockPlace) => void;
  // A write-off takes the units out of the stock; «Deshacer» puts them back (RF-IN-08).
  writeOff: (writeOff: WriteOff, isUndo: boolean) => void;
  saveBarcode: (productId: string, code: string | null) => void;
  savePhoto: (productId: string, photoUrl: string | null) => void;
}

const morphFrom = (from: Element | null | undefined): { morph?: Morph } =>
  from ? { morph: { from: () => from, to: () => document.querySelector("[data-found-name]") } } : {};

const press = (store: CountStore, key: string): void => {
  store.typed.value = typeKey(store.typed.value, key, store.step.value !== null);
};

const writeOff = (store: CountStore, { productId, quantity }: WriteOff, isUndo: boolean): void => {
  const stock = store.products.value.find(({ id }) => id === productId)?.stock ?? 0;
  patchProduct(store, productId, { stock: stock + (isUndo ? quantity : -quantity) });
};

export const countActions = (store: CountStore): CountActions => ({
  open: (product, from) => {
    const update = (): void => {
      store.productId.value = product.id;
      store.typed.value = "";
    };
    viewTransition(update, { types: ["found"], ...morphFrom(from) });
  },
  press: (key) => press(store, key),
  save: () => saveCounted(store),
  savePlace: (productId, place) => (store.places.value = { ...store.places.value, [productId]: place }),
  writeOff: (each, isUndo) => writeOff(store, each, isUndo),
  saveBarcode: (productId, barcode) => patchProduct(store, productId, { barcode }),
  savePhoto: (productId, photoUrl) => patchProduct(store, productId, { photoUrl }),
});
