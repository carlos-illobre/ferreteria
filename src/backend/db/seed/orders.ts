// The invented orders of Pedidos (CU-12) for `pnpm dev:full` and the end-to-end tests: one late to 3GE, one on its way
// to IXNOVA, ERPA's draft, one received and one cancelled; minimum stocks that suggest products to ERPA and IXNOVA
// (RF-IN-07) and an offer in ERPA's list (RF-LP-16). Totals as the order rules give them (orderTotals).
import type { Insertable, Kysely } from "kysely";
import { businessDay } from "@backend/app/businessDay";
import { addDays } from "@modules/es-ar/shared/addDays";
import type { OrderStatus } from "@shared/orders/types";
import type { Database } from "../schema";
import { commonIds } from "./commonIds";

const { suppliers, products } = commonIds;
const id = (n: number): string => `00000000-0000-7000-8000-${String(n).padStart(12, "0")}`;

interface SeedOrder {
  number: number;
  supplierId: string;
  status: OrderStatus;
  discountE2: number;
  // Days from today: started, sent, expected, received or cancelled.
  days: [created: number, sent: number | null, expected: number, closed: number | null];
  // [product, list price e4, quantity]
  lines: [string, number, number][];
  sentTotalCents: number | null;
}

const orders: SeedOrder[] = [
  {
    ...{ number: 41, supplierId: suppliers.threeGe, status: "sent", discountE2: 1000 },
    ...{ days: [-8, -8, -3, null], lines: [[products.cable, 8_900_000, 100]], sentTotalCents: 8_010_000 },
  },
  {
    ...{ number: 42, supplierId: suppliers.ixnova, status: "sent", discountE2: 500 },
    days: [-2, -2, 2, null],
    lines: [
      [products.silicone, 31_366_000, 6],
      [products.cuttingDisc, 14_205_500, 25],
    ],
    sentTotalCents: 5_161_668,
  },
  {
    ...{ number: 43, supplierId: suppliers.erpa, status: "draft", discountE2: 1000 },
    days: [0, null, 3, null],
    lines: [
      [products.tape, 21_982_500, 10],
      [products.wrench, 94_201_000, 3],
    ],
    sentTotalCents: null,
  },
  {
    ...{ number: 40, supplierId: suppliers.ixnova, status: "received", discountE2: 500 },
    ...{
      days: [-12, -12, -8, -7],
      lines: [[products.contactCement, 27_594_400, 12]],
      sentTotalCents: 3_145_762,
    },
  },
  {
    ...{ number: 39, supplierId: suppliers.erpa, status: "cancelled", discountE2: 1000 },
    ...{ days: [-15, null, -12, -14], lines: [[products.superglue, 73_999_000, 6]], sentTotalCents: null },
  },
];

const orderRow = (order: SeedOrder, clock: Date): Insertable<Database["purchase_order"]> => {
  const today = businessDay(clock);
  const [created, sent, expected, closed] = order.days;
  const day = (days: number | null): string | null => (days === null ? null : addDays(today, days));
  return {
    id: id(500 + order.number),
    number: order.number,
    supplier_id: order.supplierId,
    status: order.status,
    discount_e2: order.discountE2,
    created_at: clock.toISOString(),
    created_day: addDays(today, created),
    sent_day: day(sent),
    expected_day: day(expected),
    received_day: order.status === "received" ? day(closed) : null,
    cancelled_day: order.status === "cancelled" ? day(closed) : null,
    sent_total_cents: order.sentTotalCents,
    sent_line_count: order.sentTotalCents === null ? null : order.lines.length,
  };
};

const lineRows = (order: SeedOrder): Insertable<Database["purchase_order_line"]>[] =>
  order.lines.map(([productId, priceE4, quantity], position) => ({
    id: id(600 + order.number * 10 + position),
    order_id: id(500 + order.number),
    position,
    product_id: productId,
    list_price_e4: priceE4,
    offer_price_e4: null,
    quantity_milli: quantity * 1000,
    discount_e2: null,
    received_milli: order.status === "received" ? quantity * 1000 : 0,
  }));

// [product, minimum stock in thousandths]: the superglue (out) and the contact cement are suggested; the wrench is
// already in ERPA's draft.
const minimums = [
  [products.superglue, 12_000],
  [products.contactCement, 10_000],
  [products.wrench, 6000],
] as const;

export const seed = async (db: Kysely<Database>, clock: Date): Promise<void> => {
  await db
    .insertInto("purchase_order")
    .values(orders.map((order) => orderRow(order, clock)))
    .execute();
  await db.insertInto("purchase_order_line").values(orders.flatMap(lineRows)).execute();
  await db.updateTable("counter").set({ value: 43 }).where("name", "=", "order").execute();
  for (const [productId, min] of minimums)
    await db.updateTable("product").set({ min_stock_milli: min }).where("id", "=", productId).execute();
  await db
    .updateTable("product")
    .set({ offer_price_e4: 65_000_000, offer_until_day: addDays(businessDay(clock), 5) })
    .where("id", "=", products.superglue)
    .execute();
};
