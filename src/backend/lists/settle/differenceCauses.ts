// RF-LP-21 ADR-0067 §6 §8: the two readings of the same sheet compared product by product: the recipe's, and the second one (another
// recipe written apart or, while they are there, the supplier's old reader). Any difference is asked about.
import type { ParsedList, ProductDatum } from "../parsedList";
import { shownNumbers } from "../seen/shownNumbers";
import type { Product } from "./causeTypes";
import { titleOver } from "./cellChoice";
import { datumText } from "./datumText";
import { raise, unsettled } from "./raise";
import { groupBy, type Settling } from "./settling";

export interface SecondList {
  // recipe: written apart by the AI; reader: one of parsers/.
  by: "recipe" | "reader";
  list: ParsedList;
}

// The notes may be written in two ways: what they say is their numbers.
const numbersOf = (text: string | null): string => {
  const numbers = shownNumbers(text ?? "", new Set()).map(({ value }) => value);
  return JSON.stringify(numbers.sort((one, other) => one - other));
};

type Value = (product: Product) => unknown;
const values: [ProductDatum, Value][] = [
  ["price", ({ listPriceE4 }) => listPriceE4],
  ["vat", ({ vatRateE2 }) => vatRateE2],
  ["pack", ({ unitsPerPack }) => unitsPerPack],
  ["offer", ({ offerPriceE4, offerUntilDay }) => JSON.stringify([offerPriceE4, offerUntilDay])],
  ["unit", ({ unit }) => unit],
];
const ofRecipe: [ProductDatum, Value][] = [["note", ({ quantityNote }) => numbersOf(quantityNote)]];
// The old readers write these as the recipe of the same supplier does.
const ofReader: [ProductDatum, Value][] = [
  ["note", ({ quantityNote }) => quantityNote],
  ["suggested", ({ supplierPriceE4 }) => supplierPriceE4],
  ["name", ({ name }) => name],
  ["brand", ({ brand }) => brand],
  ["presentation", ({ presentation }) => presentation],
  ["barcodes", ({ barcodes }) => barcodes.join(",")],
];

const byCode = ({ products }: ParsedList): Map<string, Product> =>
  new Map([...products].reverse().map((product) => [product.code, product]));

// The title of the column each reading took it from: the same two columns, the same cause.
const columnsOf = (settling: Settling, datum: ProductDatum, { place, sheet: tab }: Product): string =>
  (place?.columns[datum] ?? [])
    .map((column) => titleOver(settling, { tab, row: place?.row as number, column }) ?? column)
    .join("+");

interface Compared {
  datum: ProductDatum;
  value: Value;
  other: Map<string, Product>;
}

const datumCauses = (settling: Settling, { datum, value, other }: Compared): number => {
  const secondOf = ({ code }: Product): Product => other.get(code) as Product;
  const differ = unsettled(settling, datum).filter(
    (product) => other.has(product.code) && value(product) !== value(secondOf(product)),
  );
  const keyOf = (product: Product): string => {
    const columns = [product, secondOf(product)].map((one) => columnsOf(settling, datum, one));
    return `difference ${datum} ${columns.join(" / ")}`;
  };
  for (const [key, products] of groupBy(differ, keyOf))
    raise(settling, {
      ...{ key, kind: "difference", datum, products, other },
      reason: "Las dos lecturas de la planilla no dicen lo mismo.",
      shown: (product) => ({
        first: datumText(datum, product),
        second: datumText(datum, secondOf(product)),
      }),
    });
  return differ.length;
};

// A product only one of them found.
const presenceCauses = (settling: Settling, other: Map<string, Product>): number => {
  // A person already said what to do with the ones settled.
  const known = new Set([...settling.products.keys(), ...settling.settled.keys()]);
  const mine = unsettled(settling, "product").filter(({ code }) => !other.has(code));
  const theirs = [...other.values()].filter(({ code }) => !known.has(code));
  const reason = "Una de las dos lecturas de la planilla no encontró este producto.";
  const shared = { kind: "difference", datum: "product", reason } as const;
  raise(settling, { ...shared, key: "difference product first", products: mine });
  raise(settling, {
    ...{ ...shared, key: "difference product second", products: theirs, other },
    shown: (product) => ({ second: datumText("price", product) }),
  });
  return mine.length + theirs.length;
};

// Returns how many data differ, answered or not.
export const differenceCauses = (settling: Settling, { by, list }: SecondList): number => {
  const other = byCode(list);
  const all = [...values, ...(by === "reader" ? ofReader : ofRecipe)];
  return all.reduce(
    (count, [datum, value]) => count + datumCauses(settling, { datum, value, other }),
    presenceCauses(settling, other),
  );
};
