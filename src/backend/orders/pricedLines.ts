// CU-12, RF-LP-16: an order's lines with the price of the supplier's list and its offer in force today; a line on
// offer is ordered at the offer's price. Only products of the order's supplier (404 otherwise).
import type { Insertable, Transaction } from "kysely";
import { ApiError } from "@modules/request-guard/server/apiError";
import { newId } from "@backend/app/newId";
import { lineChainColumns } from "@backend/app/storedChain";
import type { Database } from "@backend/db/schema";
import type { SaveDraft } from "@shared/orders/types";
import type { DiscountChain } from "@shared/orders/discountChain";
import type { OrderToChange } from "./orderToChange";
import type { SentDiscounts } from "./sentDiscounts";

type LineInsert = Insertable<Database["purchase_order_line"]>;

export interface LinesToPrice {
  order: OrderToChange;
  lines: { productId: string; quantityMilli: number; discounts: DiscountChain | null }[];
  today: string;
  now: Date;
}

export const linesOfDraft = (
  lines: SaveDraft["lines"],
  discounts: SentDiscounts["lines"],
): LinesToPrice["lines"] =>
  lines.map(({ productId, quantity }) => ({
    productId,
    quantityMilli: Math.round(quantity * 1000),
    discounts: discounts.get(productId) ?? null,
  }));

const pricesOf = async (trx: Transaction<Database>, { order, lines }: LinesToPrice) => {
  const products = await trx
    .selectFrom("product")
    .select(["id", "list_price_e4", "offer_price_e4", "offer_until_day"])
    .select(["is_list_with_vat", "vat_rate_e2"])
    .where(
      "id",
      "in",
      lines.map(({ productId }) => productId),
    )
    .where("supplier_id", "=", order.supplierId)
    .execute();
  return new Map(products.map((product) => [product.id, product]));
};

type Price = Awaited<ReturnType<typeof pricesOf>> extends Map<string, infer P> ? P : never;

interface LineFacts {
  toPrice: LinesToPrice;
  line: LinesToPrice["lines"][number];
  position: number;
}

const lineRow = ({ toPrice, line, position }: LineFacts, product: Price | undefined): LineInsert => {
  if (!product) throw new ApiError(404, "product_not_found", "A product is not in the supplier's list.");
  const isOffer = (product.offer_until_day ?? "") >= toPrice.today;
  return {
    id: newId(toPrice.now),
    order_id: toPrice.order.id,
    position,
    product_id: line.productId,
    list_price_e4: product.list_price_e4 ?? 0,
    offer_price_e4: isOffer ? product.offer_price_e4 : null,
    is_list_with_vat: product.is_list_with_vat,
    vat_rate_e2: product.vat_rate_e2,
    quantity_milli: line.quantityMilli,
    ...lineChainColumns(line.discounts),
    received_milli: 0,
  };
};

// Replaces the order's lines, in the order given.
export const writeLines = async (trx: Transaction<Database>, toPrice: LinesToPrice): Promise<void> => {
  await trx.deleteFrom("purchase_order_line").where("order_id", "=", toPrice.order.id).execute();
  if (!toPrice.lines.length) return;
  const prices = await pricesOf(trx, toPrice);
  const rows = toPrice.lines.map((line, position) =>
    lineRow({ toPrice, line, position }, prices.get(line.productId)),
  );
  await trx.insertInto("purchase_order_line").values(rows).execute();
};
