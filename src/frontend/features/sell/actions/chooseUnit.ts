// CU-09 RF-VE-18: another unit chosen for the product of a line: its price, its stock and the line change together. The line keeps the
// number it has, in the steps of the new unit; «Deshacer» brings the quantity it had.
import { batch } from "@preact/signals";
import { changeSaleUnit } from "@domain/ProductEdits/changeSaleUnit";
import { lineInUnit } from "@shared/sell/lineInUnit";
import { quantityInSteps } from "@shared/sell/quantityInSteps";
import type { Product, SaleLine } from "@shared/sell/types";
import { type ChosenUnit, unitPatch } from "@shared/sell/unitPatch";
import type { Sell } from "../createSell";

// From the number there was, also when the catalog came before the answer and the line was converted (followUnits): 1 un. is 1 kg, not 25.
// Written meanwhile, what was written.
const numberOf = (line: SaleLine, before: SaleLine, product: Product): number =>
  line.quantity === lineInUnit(before, product).quantity ? before.quantity : line.quantity;

export const chooseUnit = (store: Sell, { productId }: SaleLine, to: ChosenUnit): void => {
  const product = store.products.value.find(({ id }) => id === productId);
  const before = store.lines.value.find((line) => line.productId === productId);
  if (!product || !before) return;
  const quantityOf = (line: SaleLine, changed: Product): number =>
    quantityInSteps(numberOf(line, before, changed), changed, store.data.settings.unitSteps);
  const show = (now: ChosenUnit, isBack: boolean): void =>
    batch(() => {
      store.products.value = store.products.value.map((one) =>
        one.id === productId ? { ...one, ...unitPatch(one, now) } : one,
      );
      const changed = store.products.value.find(({ id }) => id === productId) as Product;
      store.lines.value = store.lines.value.map((line) => {
        if (line.productId !== productId) return line;
        const quantity = isBack ? before.quantity : quantityOf(line, changed);
        return { ...lineInUnit(line, changed), quantity };
      });
    });
  void changeSaleUnit({ product, to, show });
};
