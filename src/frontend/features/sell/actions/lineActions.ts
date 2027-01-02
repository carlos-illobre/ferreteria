// What the seller does with the lines of the sale (CU-09, RF-VE-07, RF-PR-02..RF-PR-10).
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { insertAt } from "@shared/arrays/insertAt";
import { lineInUnit } from "@shared/sell/lineInUnit";
import { stepQuantity } from "@shared/sell/stepQuantity";
import { typedQuantity } from "@shared/sell/typedQuantity";
import type { Product, SaleLine } from "@shared/sell/types";
import type { Sell } from "../createSell";
import type { ChosenUnit } from "@shared/sell/unitPatch";
import { chooseUnit } from "./chooseUnit";
import { isSellable } from "../isSellable";

export interface LineActions {
  addProduct: (product: Product) => void;
  step: (line: SaleLine, direction: 1 | -1) => void;
  // Once written; what is not a quantity changes nothing.
  typeQuantity: (line: SaleLine, text: string) => void;
  // A barcode reader's, typed over a quantity: its product is added; of nobody's, nothing.
  addByCode: (code: string) => void;
  setMarkup: (line: SaleLine, markup: number) => void;
  setManualPrice: (line: SaleLine, price: number | null) => void;
  backToCalculated: (line: SaleLine) => void;
  setSupplierDiscount: (line: SaleLine, isOn: boolean) => void;
  // RF-VE-18: what its product is sold by, from here on.
  chooseUnit: (line: SaleLine, chosen: ChosenUnit) => void;
  remove: (line: SaleLine) => void;
  select: (line: SaleLine) => void;
}

const patchLine = (store: Sell, id: string, patch: Partial<SaleLine>): void => {
  store.lines.value = store.lines.value.map((line) => (line.productId === id ? { ...line, ...patch } : line));
};

// CU-09 steps 2–3: a product already in the sale adds one more; a new one goes on top with its
// last markup (RF-PR-02).
const addProduct = (store: Sell, product: Product): void => {
  const line = store.lines.value.find(({ productId }) => productId === product.id);
  store.latestId.value = product.id;
  if (!line) {
    const added = {
      productId: product.id,
      quantity: 1,
      markup: product.lastMarkup,
      manualPrice: null,
      supplierDiscount: null,
      ...(product.content === undefined ? {} : { unit: product.unit, content: product.content }),
    };
    store.lines.value = [added, ...store.lines.value];
    return;
  }
  // RF-VE-18: one of what it is sold by now, over what the line has, which may still say its unit of before.
  const now = lineInUnit(line, product);
  patchLine(store, product.id, { ...now, quantity: now.quantity + 1 });
  showToast({ text: `Se sumó uno más de «${product.name}»`, isOk: true });
};

const backToCalculated = (store: Sell, line: SaleLine): void => {
  patchLine(store, line.productId, { manualPrice: null });
  showToast({
    text: "Volvió al precio calculado",
    onUndo: () => patchLine(store, line.productId, { manualPrice: line.manualPrice }),
  });
};

const remove = (store: Sell, line: SaleLine): void => {
  const index = store.lines.value.indexOf(line);
  store.lines.value = store.lines.value.filter((other) => other !== line);
  showToast({
    text: `Se sacó «${store.productOf(line).name}»`,
    onUndo: () => (store.lines.value = insertAt(store.lines.value, index, line)),
  });
};

const addByCode = (store: Sell, code: string): void => {
  const product = store.products.value.find((one) => one.barcode === code && isSellable(one));
  if (product) addProduct(store, product);
};

// From the quantity there is now: the one just written may not have been drawn yet.
const step = (store: Sell, { productId }: SaleLine, direction: 1 | -1): void => {
  const line = store.lines.value.find((one) => one.productId === productId);
  if (!line) return;
  const facts = { quantity: line.quantity, product: store.productOf(line), direction };
  patchLine(store, productId, { quantity: stepQuantity(facts, store.data.settings.unitSteps) });
};

export const lineActions = (store: Sell): LineActions => ({
  addProduct: (product) => addProduct(store, product),
  addByCode: (code) => addByCode(store, code),
  step: (line, direction) => step(store, line, direction),
  typeQuantity: (line, text) => {
    const quantity = typedQuantity(text, store.productOf(line), store.data.settings.unitSteps);
    if (quantity !== null) patchLine(store, line.productId, { quantity });
  },
  setMarkup: (line, markup) => {
    store.selectedId.value = line.productId;
    patchLine(store, line.productId, { markup });
  },
  setManualPrice: (line, manualPrice) => patchLine(store, line.productId, { manualPrice }),
  backToCalculated: (line) => backToCalculated(store, line),
  setSupplierDiscount: (line, isOn) => {
    const discount = store.data.settings.supplierDiscounts[store.productOf(line).supplier] ?? null;
    patchLine(store, line.productId, { supplierDiscount: isOn ? discount : null });
  },
  chooseUnit: (line, chosen) => chooseUnit(store, line, chosen),
  remove: (line) => remove(store, line),
  select: (line) => (store.selectedId.value = line.productId),
});
