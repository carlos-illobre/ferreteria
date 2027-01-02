// CU-11 RF-IN-04 RF-IN-06 RF-IN-07 RF-IN-08 RF-VE-10 RF-IN-11 RF-GE-02
import { productEdits, type ProductEdits } from "@domain/ProductEdits/productEdits";
import { saveStockPlace } from "@domain/ProductEdits/productEditsApi";
import { saveProductChange } from "@domain/ProductEdits/saveProductChange";
import { sendWriteOff } from "@domain/ProductEdits/sendWriteOff";
import { unitLabel } from "@domain/StockLabel/unitLabel";
import type { StockPlace, WriteOff } from "@shared/catalog/types";
import type { Product } from "@shared/sell/types";
import type { Count } from "./createCount";
import { saveCounted } from "./saveCounted";
import { ERASE, typeKey } from "./typeKey";

export interface CountActions extends Pick<ProductEdits, "saveBarcode" | "savePhoto"> {
  // A product found, scanned or suggested: it is counted from zero.
  open: (product: Product) => void;
  press: (key: string) => void;
  save: () => void;
  savePlace: (productId: string, place: StockPlace) => void;
  // A write-off takes the units out of the stock; «Deshacer» puts them back (RF-IN-08).
  writeOff: (writeOff: WriteOff) => void;
}

// Its toast would be over «Guardar» on the computer, and over the keys on the phone; the corrected one brings its own.
const startCorrecting = ({ unsentHere }: Count): void => unsentHere.value?.hideToast();

// On a number already saved, a digit starts another one; the erase key corrects it.
const press = (store: Count, key: string): void => {
  if (store.isPadSaved.value) startCorrecting(store);
  const typed = store.isPadSaved.value && key !== ERASE ? "" : store.typed.value;
  store.typed.value = typeKey(typed, key, store.step.value !== null);
  store.isPadSaved.value = false;
};

// RF-IN-06, RF-IN-07: where it is and its minimum, saved as Ficha de producto does.
const savePlace = (store: Count, productId: string, place: StockPlace): void => {
  // The minimum, in the unit its window showed (RF-VE-18).
  const { location, minStock, unit = null } = place;
  store.places.value = { ...store.places.value, [productId]: place };
  void saveProductChange("la ubicación y el mínimo", () =>
    saveStockPlace(productId, { location, minStock }, unit),
  );
};

// RF-IN-08, ADR-0027 §3: sent 5 s later; «Deshacer» drops it and puts the units back.
const writeOffOf = (store: Count, { patch }: ProductEdits): CountActions["writeOff"] => {
  const productOf = (id: string): Product | undefined =>
    store.products.value.find((product) => product.id === id);
  const move = (productId: string, quantity: number): void =>
    patch(productId, { stock: (productOf(productId)?.stock ?? 0) + quantity });
  return (writeOff) => {
    move(writeOff.productId, -writeOff.quantity);
    const { unit } = productOf(writeOff.productId) ?? { unit: null };
    sendWriteOff({
      ...{ writeOff: { ...writeOff, unit }, unit: unitLabel({ unit }) },
      undo: () => move(writeOff.productId, writeOff.quantity),
    });
  };
};

export const countActions = (store: Count): CountActions => {
  const edits = productEdits(store.products);
  return {
    open: (product) => {
      store.productId.value = product.id;
      store.typed.value = "";
      store.saved.value = null;
      store.isPadSaved.value = false;
    },
    press: (key) => press(store, key),
    save: () => saveCounted(store, edits.patch),
    savePlace: (productId, place) => savePlace(store, productId, place),
    writeOff: writeOffOf(store, edits),
    saveBarcode: edits.saveBarcode,
    savePhoto: edits.savePhoto,
  };
};
