import type { Order, OrderLine, OrderStatus } from "@shared/orders/types";

const SUPPLIERS = [
  "Herrajes Pampa",
  "Pinturas Centro",
  "Eléctrica Norte",
  "Grifería Río",
  "Tornillería Patagonia",
  "Ferromax",
  "Sanitarios Centro",
  "Plásticos Andinos",
];
const STATUSES: OrderStatus[] = ["sent", "draft", "sent", "received", "sent", "partial", "received", "draft"];
const EXPECTED = ["14", "", "16", "", "08", "", "", ""];

const day = (n: number): string => `2026-12-${String(n).padStart(2, "0")}`;

// `count` lines of a list without photos that add up to `total` (no discount).
const lines = (count: number, total: number): OrderLine[] =>
  Array.from({ length: count }, (_, index) => ({
    productId: null,
    name: `Producto ${index + 1}`,
    code: null,
    photoUrl: null,
    icon: "package",
    listPrice: index ? 1000 : total - (count - 1) * 1000,
    offer: null,
    quantity: 1,
    discount: null,
    received: null,
  }));

// The mockup's «Con muchos pedidos» (docs/ux/maqueta orders.html CASE === "many"): eight more orders.
export const manyOrders: Order[] = SUPPLIERS.map((supplier, index) => {
  const status = STATUSES[index] ?? "draft";
  const count = 6 + index * 3;
  const total = 84000 + index * 41350;
  const isDraft = status === "draft";
  return {
    id: `P-00${50 + index}`,
    supplier,
    status,
    discount: 0,
    lines: lines(count, total),
    createdOn: day(index + 1),
    sentOn: isDraft ? null : day(index + 1),
    expectedOn: EXPECTED[index] ? day(Number(EXPECTED[index])) : null,
    receivedOn: status === "received" ? day(index + 2) : null,
    cancelledOn: null,
    missing: status === "partial" ? { text: "Faltan 3 productos", short: "Faltan 3 productos" } : null,
    sentTotal: isDraft ? null : { net: total, lines: count },
  };
});
