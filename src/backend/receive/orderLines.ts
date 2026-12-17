// RF-CO-07, RF-CO-09: what an open order still awaits of each product and the price it was ordered at: the offer
// it was taken at or the list price, less the line's discount or else the order's (RF-CO-05, RF-LP-16), without
// VAT like the delivery note's (the list's own terms may include it, RF-LP-06).
import type { Kysely } from "kysely";
import { listVatFactor } from "@backend/app/listVatFactor";
import type { Database } from "@backend/db/schema";
import type { OpenOrderRow } from "./openOrders";

export interface AwaitedLine {
  productId: string;
  name: string;
  brand: string | null;
  unitsPerPack: number | null;
  // Ordered less what earlier receivings brought, never below zero.
  awaited: number;
  // Per unit, without VAT, in pesos.
  price: number;
}

const netPrice = (priceE4: number, discountE2: number, vatFactor: number): number =>
  Math.round(((priceE4 / 10_000) * (1 - discountE2 / 10_000) * 100) / vatFactor) / 100;

export const awaitedLines = async (db: Kysely<Database>, order: OpenOrderRow): Promise<AwaitedLine[]> => {
  const lines = await db
    .selectFrom("purchase_order_line as line")
    .innerJoin("product", "product.id", "line.product_id")
    .select(["line.product_id", "product.name", "product.brand", "product.units_per_pack"])
    .select(["line.list_price_e4", "line.offer_price_e4"])
    .select(["line.discount_e2", "line.quantity_milli", "line.received_milli"])
    .select(["product.is_list_with_vat", "product.vat_rate_e2"])
    .where("line.order_id", "=", order.id)
    .orderBy("line.position")
    .execute();
  return lines.map((line) => ({
    productId: line.product_id,
    name: line.name,
    brand: line.brand,
    unitsPerPack: line.units_per_pack,
    awaited: Math.max(0, line.quantity_milli - line.received_milli) / 1000,
    price: netPrice(
      line.offer_price_e4 ?? line.list_price_e4,
      line.discount_e2 ?? order.discountE2,
      listVatFactor(line),
    ),
  }));
};
