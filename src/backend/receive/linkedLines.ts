// CU-13 step 2, RF-CO-07, RF-CO-08, RF-IN-09: the lines read, each linked to a product of the supplier (or to be
// a provisional one) and to what its open order awaits of it; the ordered products the delivery note does not
// bring follow, with nothing arrived, so the difference shows before confirming.
import type { DeliveryNoteReading } from "@shared/receive/deliveryNoteReadingSchema";
import type { ReceivedLine } from "@shared/receive/types";
import { lineName, provisionalName } from "./lineNames";
import type { AwaitedLine } from "./orderLines";
import { productMatch, type SupplierProduct } from "./productMatch";

export interface LinkFacts {
  products: SupplierProduct[];
  // null without an open order.
  awaited: AwaitedLine[] | null;
}

type ReadLine = DeliveryNoteReading["lines"][number];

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

const ofProduct = (read: ReadLine, product: SupplierProduct, facts: LinkFacts): ReceivedLine => ({
  productId: product.id,
  provisionalName: null,
  ...lineName(product.name, product.brand),
  unitsPerPack: product.unitsPerPack ?? 1,
  ...readFacts(read),
  ...orderFacts(facts.awaited, product.id),
});

const provisional = (read: ReadLine, facts: LinkFacts): ReceivedLine => {
  const name = provisionalName(read.text);
  return {
    productId: null,
    provisionalName: name,
    ...lineName(name, null),
    unitsPerPack: 1,
    ...readFacts(read),
    ...orderFacts(facts.awaited, null),
  };
};

const linked = (read: ReadLine, facts: LinkFacts): ReceivedLine => {
  const product = productMatch(facts.products, read);
  return product ? ofProduct(read, product, facts) : provisional(read, facts);
};

const missing = (awaited: AwaitedLine): ReceivedLine => ({
  productId: awaited.productId,
  readText: "",
  provisionalName: null,
  ...lineName(awaited.name, awaited.brand),
  quantity: 0,
  unitsPerPack: awaited.unitsPerPack ?? 1,
  price: awaited.price,
  orderedQuantity: awaited.awaited,
  orderPrice: awaited.price,
});

export const linkedLines = (read: ReadLine[], facts: LinkFacts): ReceivedLine[] => {
  const lines = read.map((line) => linked(line, facts));
  const brought = new Set(lines.map(({ productId }) => productId));
  const notBrought = (facts.awaited ?? []).filter((line) => line.awaited > 0 && !brought.has(line.productId));
  return [...lines, ...notBrought.map(missing)];
};
