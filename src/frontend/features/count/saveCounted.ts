// CU-11 RF-IN-04 RF-IN-05 RNF-08
import type { SendWithUndo } from "@modules/ui-kit/client/ui/Toast/sendWithUndo";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { isCountDifferent } from "@shared/count/isCountDifferent";
import type { Product } from "@shared/sell/types";
import { shopTime } from "@shared/shopHours/shopTime";
import { countBefore, type CountBefore } from "./countBefore";
import type { Count } from "./createCount";
import { savedText } from "./savedText";
import { sendCount } from "./sendCount";
import { todayLines } from "./todayLines";
import { whyNotSaved } from "./whyNotSaved";

type Patch = (productId: string, patch: Partial<Product>) => void;

// «Deshacer»: the product comes back to the screen as it was, with what was typed.
const undoOf = (store: Count, before: CountBefore, patch: Patch): (() => void) => {
  const typed = store.typed.value;
  const { id, stock, isCounted } = before.product;
  return () => {
    patch(id, { stock, isCounted });
    store.today.value = todayLines.putBack(store.today.value, before);
    store.facts.value = { ...store.facts.value, [id]: before.facts };
    store.productId.value = id;
    store.typed.value = typed;
    store.saved.value = before.saved;
    store.isPadSaved.value = false;
  };
};

const toastOf = (product: Product, quantity: number, isDifferent: boolean): SendWithUndo["toast"] =>
  isDifferent
    ? { text: "Guardado · quedó registrado en Anomalías", icon: "triangle-alert" }
    : { text: `${savedText(product, quantity)} · escaneá el próximo`, isOk: true };

// The count replaces the stock and joins «Contados hoy»; the product stays on screen, saved, to check it or correct it.
const show = (store: Count, { product, facts }: CountBefore, patch: Patch): void => {
  const quantity = Number(store.quantity.value);
  const countedAt = `Hoy, ${shopTime.clockOf(new Date())}`;
  patch(product.id, { stock: quantity, isCounted: true });
  store.today.value = todayLines.add(store.today.value, { productId: product.id, quantity, time: "Ahora" });
  store.facts.value = { ...store.facts.value, [product.id]: { ...facts, countedAt } };
  store.isPadSaved.value = true;
};

const save = (store: Count, before: CountBefore, patch: Patch): void => {
  const quantity = Number(store.quantity.value);
  const isDifferent = isCountDifferent(before.product, quantity, store.data.countDiff);
  const toast = toastOf(before.product, quantity, isDifferent);
  sendCount(store, { before, quantity, toast, undo: undoOf(store, before, patch) });
  show(store, before, patch);
  store.saved.value = { quantity, isDifferent };
};

// «Guardar» (CU-11): a difference goes to Anomalías (RF-IN-05). Typing another number and saving again corrects it.
export const saveCounted = (store: Count, patch: Patch): void => {
  const product = store.product.value;
  if (!product) return;
  const why = whyNotSaved(store) ?? (store.quantity.value === null ? "Escribí cuántos hay" : null);
  if (why) return void showToast({ text: why, icon: "info" });
  save(store, countBefore(store, product), patch);
};
