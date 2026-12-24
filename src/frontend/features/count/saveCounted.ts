// CU-11 RF-IN-04 RF-IN-05 RNF-08 RF-GE-05
import { sendWithUndo, type SendWithUndo } from "@modules/ui-kit/client/ui/Toast/sendWithUndo";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { unitLabel } from "@domain/StockLabel/unitLabel";
import { isCountDifferent } from "@shared/count/isCountDifferent";
import type { Product } from "@shared/sell/types";
import { saveCount } from "./api";
import type { Count } from "./createCount";

type Patch = (productId: string, patch: Partial<Product>) => void;

// «Deshacer»: the product comes back to the screen as it was, with what was typed.
const undoOf = (store: Count, product: Product, patch: Patch): (() => void) => {
  const { typed, today } = { typed: store.typed.value, today: store.today.value };
  return () => {
    patch(product.id, { stock: product.stock, isCounted: product.isCounted });
    store.today.value = today;
    store.productId.value = product.id;
    store.typed.value = typed;
  };
};

const toastOf = (store: Count, product: Product, quantity: number): SendWithUndo["toast"] => {
  if (isCountDifferent(product, quantity, store.data.countDiff))
    return { text: "Guardado · quedó registrado en Anomalías", icon: "triangle-alert" };
  return { text: `Guardado: ${store.typed.value} ${unitLabel(product)} · escaneá el próximo`, isOk: true };
};

// «Guardar y seguir» (CU-11): the count replaces the stock, joins «Contados hoy» and the screen is left
// ready for the next product; a difference goes to Anomalías (RF-IN-05). It is sent once «Deshacer» is gone
// (ADR-0027 §3).
export const saveCounted = (store: Count, patch: Patch): void => {
  const product = store.product.value;
  const quantity = store.quantity.value;
  if (!product) return;
  if (quantity === null) return void showToast({ text: "Escribí cuántos hay", icon: "info" });
  const name = product.name;
  sendWithUndo({
    toast: toastOf(store, product, quantity),
    send: (key) => saveCount({ productId: product.id, quantity }, key),
    undo: undoOf(store, product, patch),
    failedText: `No se pudo guardar el conteo de ${name}`,
    savedText: `Se guardó el conteo de ${name}`,
  });
  patch(product.id, { stock: quantity, isCounted: true });
  store.today.value = [{ productId: product.id, quantity, time: "Ahora" }, ...store.today.value];
  store.productId.value = null;
  store.typed.value = "";
};
