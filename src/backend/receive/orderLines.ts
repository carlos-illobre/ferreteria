// RF-CO-07, RF-CO-09: what an open order still awaits of each product and the price it was ordered at: the offer
// it was taken at or the list price, less the line's discount or else the order's (RF-CO-05, RF-LP-16), without
// VAT like the delivery note's (the list's own terms may include it, RF-LP-06).
import { chosenUnit } from "@backend/app/chosenUnit";
import type { SoldBy } from "@shared/sell/types";
import type { Kysely, Selectable } from "kysely";
import { listVatFactor } from "@backend/app/listVatFactor";
import { storedChain, storedLineChain } from "@backend/app/storedChain";
import type { Database } from "@backend/db/schema";
import { chainLeft, chainParts, type DiscountChain } from "@shared/orders/discountChain";
import { halfUp } from "@shared/units/halfUp";
import type { OpenOrderRow } from "./openOrders";

export interface AwaitedLine {
  productId: string;
  name: string;
  brand: string | null;
  unitsPerPack: number | null;
  // RF-VE-18: empty, as the list says.
  soldBy: SoldBy;
  // Ordered less what earlier receivings brought, never below zero.
  awaited: number;
  // Per unit, without VAT, in pesos.
  price: number;
  // The same before its discounts: some invoices bring it, and the discounts at the foot (RF-CO-09).
  priceBefore: number;
}

// To the cent, exact: a rounded discount would be pesos of difference in an expensive product.
const netPrice = (priceE4: number, chain: DiscountChain, vatFactor: number): number => {
  const withVat = chainParts * BigInt(Math.round(vatFactor * 10_000)) * 100n;
  return Number(halfUp(BigInt(priceE4) * chainLeft(chain) * 10_000n, withVat)) / 100;
};

type PricedLine = Pick<Selectable<Database["purchase_order_line"]>, "offer_price_e4" | "list_price_e4"> &
  Parameters<typeof listVatFactor>[0];

const pricesOf = (line: PricedLine, chain: DiscountChain): Pick<AwaitedLine, "price" | "priceBefore"> => {
  const priceE4 = line.offer_price_e4 ?? line.list_price_e4;
  const vatFactor = listVatFactor(line);
  return { price: netPrice(priceE4, chain, vatFactor), priceBefore: netPrice(priceE4, [], vatFactor) };
};

export const awaitedLines = async (db: Kysely<Database>, order: OpenOrderRow): Promise<AwaitedLine[]> => {
  const lines = await db
    .selectFrom("purchase_order_line as line")
    .innerJoin("product", "product.id", "line.product_id")
    .select(["line.product_id", "product.name", "product.brand", "product.units_per_pack"])
    .select(["product.unit", "product.unit_content_milli"])
    .select(["line.list_price_e4", "line.offer_price_e4"])
    .select(["line.discount_e2", "line.discount_chain", "line.quantity_milli", "line.received_milli"])
    // ADR-0065 §4: the terms it was sent with; an order from before they were kept, its product's.
    .select(({ fn }) => [
      fn.coalesce("line.is_list_with_vat", "product.is_list_with_vat").as("is_list_with_vat"),
      fn.coalesce("line.vat_rate_e2", "product.vat_rate_e2").as("vat_rate_e2"),
    ])
    .where("line.order_id", "=", order.id)
    .orderBy("line.position")
    .execute();
  const orderChain = storedChain({ discount_e2: order.discountE2, discount_chain: order.discountChain });
  return lines.map((line) => ({
    productId: line.product_id,
    name: line.name,
    brand: line.brand,
    unitsPerPack: line.units_per_pack,
    soldBy: chosenUnit(line),
    awaited: Math.max(0, line.quantity_milli - line.received_milli) / 1000,
    ...pricesOf(line, storedLineChain(line) ?? orderChain),
  }));
};
