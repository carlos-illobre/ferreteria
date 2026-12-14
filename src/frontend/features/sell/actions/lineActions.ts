import { showToast } from "@lib/ui/index";
import { stepQuantity } from "@shared/sell/stepQuantity";
import type { Product, SaleLine } from "@shared/sell/types";
import type { SellStore } from "../createSellStore";
import { moveLines } from "./moveLines";

export interface LineActions {
  addProduct: (product: Product) => void;
  step: (line: SaleLine, direction: 1 | -1) => void;
  setMarkup: (line: SaleLine, markup: number) => void;
  setManualPrice: (line: SaleLine, price: number | null) => void;
  backToCalculated: (line: SaleLine) => void;
  setSupplierDiscount: (line: SaleLine, isOn: boolean) => void;
  remove: (line: SaleLine) => void;
  select: (line: SaleLine) => void;
}

const patchLine = (store: SellStore, id: string, patch: Partial<SaleLine>): void => {
  store.lines.value = store.lines.value.map((line) => (line.productId === id ? { ...line, ...patch } : line));
};

// CU-09 steps 2–3: a product already in the sale adds one more; a new one goes on top with its
// last markup (RF-PR-02).
const addProduct = (store: SellStore, product: Product): void => {
  const line = store.lines.value.find(({ productId }) => productId === product.id);
  if (!line) {
    const added = {
      productId: product.id,
      quantity: 1,
      markup: product.lastMarkup,
      manualPrice: null,
      supplierDiscount: null,
    };
    store.lines.value = [added, ...store.lines.value];
    return;
  }
  patchLine(store, product.id, { quantity: line.quantity + 1 });
  showToast({ text: `Se sumó uno más de «${product.name}»`, isOk: true });
};

const backToCalculated = (store: SellStore, line: SaleLine): void => {
  patchLine(store, line.productId, { manualPrice: null });
  showToast({
    text: "Volvió al precio calculado",
    onUndo: () => patchLine(store, line.productId, { manualPrice: line.manualPrice }),
  });
};

const remove = (store: SellStore, line: SaleLine): void => {
  const index = store.lines.value.indexOf(line);
  moveLines(() => {
    store.lines.value = store.lines.value.filter((other) => other !== line);
    showToast({
      text: `Se sacó «${store.productOf(line).name}»`,
      onUndo: () => moveLines(() => (store.lines.value = store.lines.value.toSpliced(index, 0, line))),
    });
  });
};

// What the seller does with the lines of the sale (CU-09, RF-VE-07, RF-PR-02..RF-PR-10).
export const lineActions = (store: SellStore): LineActions => ({
  addProduct: (product) => moveLines(() => addProduct(store, product)),
  step: (line, direction) => {
    const unit = store.productOf(line).unit;
    patchLine(store, line.productId, {
      quantity: stepQuantity({ quantity: line.quantity, unit, direction }, store.data.settings.unitSteps),
    });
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
  remove: (line) => remove(store, line),
  select: (line) => (store.selectedId.value = line.productId),
});
