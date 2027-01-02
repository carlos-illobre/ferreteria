// RF-LP-21 ADR-0067 §8: a doubt over some products, with the same cause: if a person already said it, it is done as they said; if
// not, it is a question, and those products wait.
import type { ProductDatum } from "../parsedList";
import type { Cause, CauseCase, Choice, Product, Ruling } from "./causeTypes";
import { withCell } from "./cellChoice";
import { placedAs } from "./datumPlace";
import { isInsisted, isSlip } from "./slips";
import { caseOf, leave, rulingOf, settle, type Settling } from "./settling";

export interface Doubt extends Pick<Cause, "key" | "kind" | "reason"> {
  datum: ProductDatum | "product";
  products: Product[];
  // The same product as the other reading has it, or its other row.
  other?: Map<string, Product>;
  // What was said does not fit: it is asked once more.
  isAgain?: true;
  shown?: (product: Product) => Pick<CauseCase, "first" | "second">;
}

// What each datum is in a product, and how it is when it has none.
const without: Record<ProductDatum, Partial<Product>> = {
  ...{ code: {}, name: {}, price: {} },
  offer: { offerPriceE4: null, offerUntilDay: null },
  ...{ unit: { unit: null }, pack: { unitsPerPack: null }, note: { quantityNote: null } },
  ...{ vat: { vatRateE2: null }, brand: { brand: null }, presentation: { presentation: null } },
  ...{ suggested: { supplierPriceE4: null }, barcodes: { barcodes: [] } },
};
const fieldsOf: Partial<Record<ProductDatum, (keyof Product)[]>> = { name: ["name"] };

// What the other reading says of that datum only.
const taken = (datum: ProductDatum, other: Product): Partial<Product> => {
  const fields = fieldsOf[datum] ?? (Object.keys(without[datum]) as (keyof Product)[]);
  return Object.fromEntries(fields.map((field) => [field, other[field]]));
};

type Said = Product | "leave" | null;

// Taking a whole row that has something nobody could read would take that too.
const isUnsure = ({ unsure }: Settling, datum: Doubt["datum"], chosen: Product): boolean =>
  datum === "product" && unsure.has(chosen);

const chosenBy = ({ kind }: Choice, [product, second]: [Product, Product | undefined]): Product =>
  kind === "second" && second ? second : product;

// What can not be compared with a cell is not saved.
const isPlaced = (datum: ProductDatum, { place, offerPriceE4 }: Product): boolean =>
  datum !== "offer" || offerPriceE4 === null || !!place?.offer;

// As the other reading, or the other row, has it.
const asOther = (product: Product, datum: Doubt["datum"], second: Product | undefined): Said => {
  if (!second) return "leave";
  if (datum === "product") return second;
  return isPlaced(datum, second)
    ? placedAs({ ...product, ...taken(datum, second) }, datum, second.place)
    : "leave";
};

const withNone = (product: Product, datum: Doubt["datum"]): Product =>
  datum === "product" ? product : placedAs({ ...product, ...without[datum] }, datum);

// null: the answer says nothing of this row (that cell is empty in it).
const answered = (
  settling: Settling,
  { datum, other }: Doubt,
  [choice, product]: [Choice, Product],
): Said => {
  if (choice.kind === "cell") return withCell(settling, product, { datum: datum as ProductDatum, choice });
  const second = other?.get(product.code);
  if (isUnsure(settling, datum, chosenBy(choice, [product, second]))) return "leave";
  const said: Partial<Record<Choice["kind"], Said>> = {
    second: asOther(product, datum, second),
    none: withNone(product, datum),
    ...{ leave: "leave", notNeeded: "leave" },
  };
  return said[choice.kind] ?? product;
};

const ask = (settling: Settling, { products, shown, isAgain, ...doubt }: Doubt): void => {
  for (const { code } of products) settling.waiting.add(code);
  const cases = products.map((product) => ({ ...caseOf(settling, product), ...shown?.(product) }));
  const { key, kind, reason, datum } = doubt;
  const cause = { key, kind, reason, datum, cases, titles: [] };
  settling.causes.push(isAgain ? { ...cause, isAgain } : cause);
};

// The ones whose answer does not fit: with another product first, if there is one.
const slipsOf = (settling: Settling, doubt: Doubt, { choice, rowKeys }: Ruling): Product[] => {
  const slips = doubt.products.filter((product) => {
    if (!rowKeys.includes(caseOf(settling, product).rowKey)) return false;
    const said = answered(settling, doubt, [choice, product]);
    if (said === null || said === "leave") return false;
    return isSlip(settling, { choice, product, said, other: doubt.other?.get(product.code) });
  });
  return [...slips.slice(1), ...slips.slice(0, 1)];
};

// It is for the rows that person saw and no other: the ones it does not reach are another question.
const answer = (settling: Settling, doubt: Doubt, ruling: Ruling): void => {
  const seen = new Set(ruling.rowKeys);
  const rest = doubt.products.filter((product) => {
    if (!seen.has(caseOf(settling, product).rowKey)) return true;
    const said = answered(settling, doubt, [ruling.choice, product]);
    if (said === null) return true;
    settle(settling, product.code, doubt.datum);
    if (said === "leave") leave(settling, product);
    else settling.products.set(product.code, said);
    return false;
  });
  raise(settling, { ...doubt, key: `${doubt.key} (resto)`, products: rest });
};

const answerOrInsist = (settling: Settling, doubt: Doubt, ruling: Ruling): void => {
  const isSure = doubt.datum !== "price" || isInsisted(settling, ruling);
  const slips = isSure ? [] : slipsOf(settling, doubt, ruling);
  if (!slips.length) return answer(settling, doubt, ruling);
  const others = doubt.products.filter((product) => !slips.includes(product));
  ask(settling, { ...doubt, isAgain: true, products: [...slips, ...others] });
};

export function raise(settling: Settling, doubt: Doubt): void {
  if (!doubt.products.length) return;
  const ruling = rulingOf(settling, doubt.key);
  if (ruling) answerOrInsist(settling, doubt, ruling);
  else ask(settling, doubt);
}

// The ones still sure, whose datum nobody settled: a product asks one thing at a time.
export const unsettled = (
  { products, waiting, settled }: Settling,
  datum: ProductDatum | "product",
): Product[] =>
  [...products.values()].filter(({ code }) => !waiting.has(code) && !settled.get(code)?.has(datum));
