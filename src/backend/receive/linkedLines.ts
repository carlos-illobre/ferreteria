// CU-13 step 2, RF-CO-07, RF-CO-08, RF-IN-09: the lines read, each linked to a product of the supplier (or to be
// a provisional one) and to what its open order awaits of it; the ordered products the delivery note does not
// bring follow, with nothing arrived, so the difference shows before confirming.
import type { DeliveryNoteReading } from "@shared/receive/deliveryNoteReadingSchema";
import type { LineOption, ReceivedLine } from "@shared/receive/types";
import { lineName, provisionalName } from "@shared/receive/lineNames";
import type { AwaitedLine } from "./orderLines";
import { type MatchFacts, productMatch, type SupplierProduct } from "./productMatch";

export interface LinkFacts extends MatchFacts {
  // null without an open order.
  awaited: AwaitedLine[] | null;
}

export type ReadLine = DeliveryNoteReading["lines"][number];

const orderFacts = (awaited: AwaitedLine[] | null, productId: string | null) => {
  if (awaited === null) return { orderedQuantity: null, orderPrice: null };
  const line = awaited.find((each) => each.productId === productId);
  return line
    ? { orderedQuantity: line.awaited, orderPrice: line.price, orderPriceBefore: line.priceBefore }
    : { orderedQuantity: 0, orderPrice: null };
};

// What was read: not read, nothing arrived; and the user sees $ 0 (a provisional one gets no price, RF-PR-08).
const readFacts = (read: ReadLine) => ({
  readText: read.text,
  quantity: read.quantity ?? 0,
  price: read.price ?? 0,
});

const productFacts = (product: SupplierProduct, { awaited }: LinkFacts) => ({
  productId: product.id,
  ...lineName(product.name, product.brand),
  unitsPerPack: product.unitsPerPack ?? 1,
  ...product.soldBy,
  ...orderFacts(awaited, product.id),
});

const optionOf = (product: SupplierProduct, facts: LinkFacts): LineOption => ({
  ...productFacts(product, facts),
  ...{ name: product.name, brand: product.brand ?? "", code: product.code ?? "" },
  isDiscontinued: product.isDiscontinued,
});

const provisional = (read: ReadLine, { awaited }: LinkFacts) => {
  const name = provisionalName(read.text);
  const facts = { productId: null, unitsPerPack: 1, ...lineName(name, null), ...orderFacts(awaited, null) };
  return { ...facts, provisionalName: name };
};

export const linkedLine = (read: ReadLine, facts: LinkFacts): ReceivedLine => {
  const { product, isGuess, options } = productMatch(facts, read);
  return {
    ...(product ? { ...productFacts(product, facts), provisionalName: null } : provisional(read, facts)),
    ...readFacts(read),
    match: isGuess ? "likely" : null,
    options: options.map((one) => optionOf(one, facts)),
  };
};

const missing = (awaited: AwaitedLine): ReceivedLine => ({
  productId: awaited.productId,
  readText: "",
  provisionalName: null,
  ...lineName(awaited.name, awaited.brand),
  quantity: 0,
  unitsPerPack: awaited.unitsPerPack ?? 1,
  ...awaited.soldBy,
  price: awaited.price,
  orderedQuantity: awaited.awaited,
  orderPrice: awaited.price,
  ...{ match: null, options: [] },
});

export const linkedLines = (read: ReadLine[], facts: LinkFacts): ReceivedLine[] => {
  const lines = read.map((line) => linkedLine(line, facts));
  const brought = new Set(lines.map(({ productId }) => productId));
  const notBrought = (facts.awaited ?? []).filter((line) => line.awaited > 0 && !brought.has(line.productId));
  return [...lines, ...notBrought.map(missing)];
};
