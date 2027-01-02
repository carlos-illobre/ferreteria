// CU-10 RF-VE-18: what the list says of the product of a paper line, when the price noted looks like the one of all of it: «Parece el precio de los
// 25 kg». null: it does not, or the line is already taken so.
import { computed } from "@preact/signals";
import { deviceRows } from "@domain/DeviceCatalog/deviceCatalog";
import { looksWhole } from "@shared/sales/looksWhole";
import type { PaperLine } from "./createPaper";
import { parseAmount } from "./parseAmount";

// The ones a person chose the unit of: few.
const chosen = computed(
  () => new Map(deviceRows.value.filter(({ content }) => content !== undefined).map((row) => [row.id, row])),
);
// Of one never sold.
const usualMarkup = 100;

export const wholeOf = (line: PaperLine): Pick<PaperLine, "unit" | "content"> | null => {
  const product = chosen.value.get(String(line.productId));
  if (!product || line.content === null) return null;
  const isIt = looksWhole(parseAmount(line.price), product, product.lastMarkup ?? usualMarkup);
  return isIt ? { unit: line.unit, content: line.content } : null;
};
