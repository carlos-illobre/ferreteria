import { viewTransition } from "@lib/motion/viewTransition";
import { showToast } from "@lib/ui/index";
import { unitLabel } from "@domain/StockLabel/unitLabel";
import { isCountDifferent } from "@shared/count/isCountDifferent";
import type { Product } from "@shared/sell/types";
import { saveCount } from "./api";
import type { CountStore } from "./createCount";
import { patchProduct } from "./patchProduct";

// The name of the product saved flies into the first row of «Contados hoy» (T6: added to the mockup's motion).
const toToday = {
  from: () => document.querySelector("[data-found-name]"),
  to: () => document.querySelector("[data-today-name]"),
};

// «Deshacer»: the product comes back to the screen as it was, with what was typed.
const undoOf = (store: CountStore, product: Product): (() => void) => {
  const { typed, today } = { typed: store.typed.value, today: store.today.value };
  return () =>
    viewTransition(
      () => {
        patchProduct(store, product.id, { stock: product.stock, isCounted: product.isCounted });
        store.today.value = today;
        store.productId.value = product.id;
        store.typed.value = typed;
      },
      { types: ["counted"] },
    );
};

const toastOf = (store: CountStore, product: Product, quantity: number): void => {
  const onUndo = undoOf(store, product);
  if (isCountDifferent(product, quantity))
    return void showToast({
      text: "Guardado · quedó registrado en Anomalías",
      icon: "triangle-alert",
      onUndo,
    });
  const text = `Guardado: ${store.typed.value} ${unitLabel(product)} · escaneá el próximo`;
  showToast({ text, isOk: true, onUndo });
};

// «Guardar y seguir» (CU-11): the count replaces the stock, joins «Contados hoy» and the screen is left
// ready for the next product; a difference goes to Anomalías (RF-IN-05).
export const saveCounted = async (store: CountStore): Promise<void> => {
  const product = store.product.value;
  const quantity = store.quantity.value;
  if (!product || store.isSaving.value) return;
  if (quantity === null) return void showToast({ text: "Escribí cuántos hay", icon: "info" });
  store.isSaving.value = true;
  await saveCount();
  store.isSaving.value = false;
  toastOf(store, product, quantity);
  const entry = { productId: product.id, quantity, time: "Ahora" };
  viewTransition(
    () => {
      patchProduct(store, product.id, { stock: quantity, isCounted: true });
      store.today.value = [entry, ...store.today.value];
      store.productId.value = null;
      store.typed.value = "";
    },
    { types: ["counted"], morph: toToday },
  );
};
