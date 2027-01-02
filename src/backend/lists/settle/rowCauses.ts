// RF-LP-21 ADR-0067 §8: the doubts over the rows as they were read: a datum that can not be read, a code twice with two prices, cells
// out of place, and a value that is not the one seen in the row.
import type { ProductDatum } from "../parsedList";
import type { DatumFault } from "../recipe/placing";
import { rebuild } from "../seen/rebuild";
import type { Product } from "./causeTypes";
import { datumText } from "./datumText";
import { raise, unsettled } from "./raise";
import { groupBy, type Settling } from "./settling";

// What two rows of the same code must share to be the same thing.
const moneyOf = (product: Product): string =>
  JSON.stringify([
    ...[product.listPriceE4, product.vatRateE2, product.unitsPerPack, product.unit],
    ...[product.offerPriceE4, product.offerUntilDay, product.quantityNote],
  ]);

const faultsOf = ({ reading }: Settling): Map<Product, DatumFault[]> =>
  new Map(reading.unread.flatMap(({ product, faults }) => (product ? [[product, faults] as const] : [])));

// The products of the list by their code; the ones twice, asked about.
export const enterProducts = (settling: Settling): void => {
  const faults = faultsOf(settling);
  for (const product of faults.keys()) settling.unsure.add(product);
  const isSame = (one: Product, other: Product): boolean =>
    !faults.has(one) && !faults.has(other) && moneyOf(one) === moneyOf(other);
  const other = new Map<string, Product>();
  for (const [code, [first, ...rest]] of groupBy(
    [...settling.reading.list.products, ...faults.keys()],
    ({ code }) => code,
  )) {
    settling.products.set(code, first as Product);
    const another = rest.find((one) => !isSame(first as Product, one));
    if (another) other.set(code, another);
  }
  raise(settling, {
    ...{ key: "repeated", kind: "repeated", datum: "product", other },
    reason: "El código está dos veces, con datos distintos.",
    products: [...settling.products.values()].filter(({ code }) => other.has(code)),
    shown: (product) => ({
      first: datumText("price", product),
      second: datumText("price", other.get(product.code) as Product),
    }),
  });
};

// «está vacío», «no es un número»: the same whatever the cell said.
const withoutValue = (reason: string): string => reason.replace(/«[^»]*»/g, "«…»").replace(/\d+/g, "#");

export const readingFaults = (settling: Settling): void => {
  const faults = [...faultsOf(settling)].flatMap(([product, all]) =>
    all.map((fault) => ({ ...fault, code: product.code })),
  );
  const groups = groupBy(faults, ({ datum, reason }) => `fault ${datum} ${withoutValue(reason)}`);
  for (const [key, group] of groups) {
    const codes = new Set(group.map(({ code }) => code));
    const { datum, reason } = group[0] as (typeof group)[number];
    // A code twice was asked about already.
    const products = unsettled(settling, "product").filter(({ code }) => codes.has(code));
    raise(settling, { key, kind: "fault", datum, reason, products });
  }
};

// RF-LP-14: a symbolic price is the supplier's way of saying that it does not sell it; nought says nothing.
export const zeroCauses = (settling: Settling): void =>
  raise(settling, {
    ...{ key: "zero", kind: "fault", datum: "price", reason: "El precio es cero." },
    products: unsettled(settling, "price").filter(({ listPriceE4 }) => listPriceE4 <= 0),
  });

export const oddCauses = (settling: Settling): void => {
  const odd = new Set(settling.reading.odd.map(({ sheet, row }) => `${row} ${sheet}`));
  raise(settling, {
    ...{ key: "odd", kind: "odd", datum: "price" },
    reason: "La fila tiene las celdas corridas: no están donde las tienen las demás.",
    products: unsettled(settling, "price").filter(({ sheet, place }) => odd.has(`${place?.row} ${sheet}`)),
  });
};

const unseenReason = {
  hidden: "El proveedor escondió esa fila o esa columna: en la planilla no se ve.",
  other: "Lo leído no es lo que se ve en la fila de la planilla.",
};

// The sheet rebuilt from what was read, against the one seen. Returns how many cells were compared.
export const unseenCauses = (settling: Settling): number => {
  const products = [...settling.products.values()].filter(({ code }) => !settling.waiting.has(code));
  const { cellCount, mismatches } = rebuild(settling.seen, products);
  // A code or a name that is not the one seen leaves the price in doubt.
  const found = mismatches.map(({ code, datum, seen }) => ({
    code,
    datum: (datum === "code" || datum === "name" ? "price" : datum) as ProductDatum,
    why: seen === null ? ("hidden" as const) : ("other" as const),
  }));
  for (const [key, group] of groupBy(found, ({ datum, why }) => `unseen ${datum} ${why}`)) {
    const { datum, why } = group[0] as (typeof group)[number];
    const codes = new Set(group.map(({ code }) => code));
    const asked = unsettled(settling, datum).filter(({ code }) => codes.has(code));
    raise(settling, { key, kind: "unseen", datum, reason: unseenReason[why], products: asked });
  }
  return cellCount;
};
