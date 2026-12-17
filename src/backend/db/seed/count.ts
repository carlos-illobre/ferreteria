// The invented data of Inventario (CU-11) for `pnpm dev:full` and the end-to-end tests: where some products are
// and their minimum (RF-IN-06, RF-IN-07), and sales of the last days, so the progress and the suggestions have
// something to measure (RF-IN-10, RF-IN-13). The sales are only what the count reads: they move no stock.
import type { Kysely } from "kysely";
import { businessDay } from "@backend/app/businessDay";
import type { Database } from "../schema";
import { commonIds } from "./commonIds";

const { products } = commonIds;
const id = (n: number): string => `00000000-0000-7000-8000-${String(n).padStart(12, "0")}`;

// [product, location, minimum or null]
const places = [
  [products.contactCement, "Pasillo 2 · Estante C", 6],
  [products.wrench, "Pasillo 4 · Estante A", 4],
  [products.superglue, "Pasillo 3 · Cajón 12", null],
  [products.cuttingDisc, "Pasillo 4 · Estante A", null],
  [products.silicone, "Pasillo 1 · Estante B", 10],
  [products.cable, "Depósito · Rollo 3", null],
] as const;

// [product, unit price in pesos], as the other seeds sell them; the cost is two thirds of the price.
const disc = [products.cuttingDisc, 2578.3] as const;
const tape = [products.tape, 3990.15] as const;

// [days before, product and price, quantity]: one sale each, from yesterday back.
const sold = [
  [1, disc, 2],
  [1, [products.contactCement, 5008.38], 1],
  [2, disc, 1],
  [3, tape, 3],
  [4, disc, 5],
  [6, tape, 1],
  [9, [products.screw, 124.93], 40],
  [12, [products.cable, 1615.35], 12.5],
] as const;

const saleRows = (clock: Date) =>
  sold.map(([days, [, price], quantity], index) => {
    const at = new Date(clock.getTime() - days * 86_400_000).toISOString();
    return {
      id: id(1101 + index),
      sold_at: at,
      day: businessDay(new Date(at)),
      is_paper: 0 as const,
      payment_method: "cash" as const,
      invoice_type: "B" as const,
      customer_id: null,
      surcharge_e2: 0,
      total_cents: Math.round(price * quantity * 100),
      voided_at: null,
      void_reason: null,
      created_at: at,
    };
  });

const lineRows = () =>
  sold.map(([, [productId, price], quantity], index) => ({
    id: id(1151 + index),
    sale_id: id(1101 + index),
    position: 0,
    product_id: productId,
    quantity_milli: quantity * 1000,
    unit_price_e4: Math.round(price * 10_000),
    unit_cost_e4: Math.round(price * 6600),
    markup_e2: 5000,
    is_manual_price: 0 as const,
    supplier_discount_e2: null,
  }));

export const seed = async (db: Kysely<Database>, clock: Date): Promise<void> => {
  for (const [productId, location, min] of places)
    await db
      .updateTable("product")
      .set({ location, min_stock_milli: min === null ? null : min * 1000 })
      .where("id", "=", productId)
      .execute();
  await db.insertInto("sale").values(saleRows(clock)).execute();
  await db.insertInto("sale_line").values(lineRows()).execute();
};
