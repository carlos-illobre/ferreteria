// CU-09 RF-VE-18: another unit chosen for the product of a line: its price, its stock and the line change together. The line keeps the
// number it has, in the steps of the new unit; «Deshacer» brings the quantity it had.
import { batch } from "@preact/signals";
import { changeSaleUnit } from "@domain/ProductEdits/changeSaleUnit";
import { lineInUnit } from "@shared/sell/lineInUnit";
import { quantityInSteps } from "@shared/sell/quantityInSteps";
import type { Product, SaleLine } from "@shared/sell/types";
import { type ChosenUnit, unitPatch } from "@shared/sell/unitPatch";
import type { Sell } from "../createSell";

export const chooseUnit = (store: Sell, { productId }: SaleLine, to: ChosenUnit): void => {
  const find = <One>(all: One[], isIt: (one: One) => boolean): One | undefined => all.find(isIt);
  const product = find(store.products.value, ({ id }) => id === productId);
  if (!product) return;
  const quantityNow = (): number =>
    find(store.lines.value, (one) => one.productId === productId)?.quantity ?? 1;
  const before = quantityNow();
  const show = (now: ChosenUnit, quantityOf: (changed: Product) => number): void => {
    const change = (one: Product): Product => ({ ...one, ...unitPatch(one, now) });
    batch(() => {
      store.products.value = store.products.value.map((one) => (one.id === productId ? change(one) : one));
      const changed = find(store.products.value, ({ id }) => id === productId) as Product;
      const quantity = quantityOf(changed);
      store.lines.value = store.lines.value.map((line) =>
        line.productId === productId ? { ...lineInUnit(line, changed), quantity } : line,
      );
    });
  };
  void changeSaleUnit({
    ...{ product, to },
    show: (now, isBack) => {
      const quantity = quantityNow();
      show(now, (changed) =>
        isBack ? before : quantityInSteps(quantity, changed, store.data.settings.unitSteps),
      );
    },
  });
};
