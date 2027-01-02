// RF-CO-05: the discounts a screen sends, of the order and of its lines. One from before the chains knows only the single
// one: while it is what the stored ones are worth, they stay; changed, it takes their place.
import type { Transaction } from "kysely";
import { storedChain } from "@backend/app/storedChain";
import type { Database } from "@backend/db/schema";
import { chainE2, type DiscountChain, singleChain } from "@shared/orders/discountChain";
import { storedLines } from "./storedLines";

interface Sent {
  discount: number;
  discounts?: DiscountChain | undefined;
}
export interface SentLineDiscount {
  productId: string;
  discount: number | null;
  discounts?: DiscountChain | null | undefined;
}

const chainSent = ({ discount, discounts }: Sent, stored: DiscountChain | null): DiscountChain => {
  if (discounts) return discounts;
  const e2 = Math.round(discount * 100);
  return stored && chainE2(stored) === e2 ? stored : singleChain(e2);
};

const ownSent = (
  { discount, discounts }: SentLineDiscount,
  stored: DiscountChain | null,
): DiscountChain | null => {
  if (discounts !== undefined) return discounts;
  return discount === null ? null : chainSent({ discount }, stored);
};

export interface SentDiscounts {
  order: DiscountChain;
  // By product; null takes the order's.
  lines: Map<string, DiscountChain | null>;
}

export const sentDiscounts = async (
  trx: Transaction<Database>,
  orderId: string,
  sent: Sent & { lines: SentLineDiscount[] },
): Promise<SentDiscounts> => {
  const order = await trx
    .selectFrom("purchase_order")
    .select(["discount_e2", "discount_chain"])
    .where("id", "=", orderId)
    .executeTakeFirstOrThrow();
  const stored = new Map(
    (await storedLines(trx, orderId)).map(({ productId, discounts }) => [productId, discounts]),
  );
  return {
    order: chainSent(sent, storedChain(order)),
    lines: new Map(
      sent.lines.map((line) => [line.productId, ownSent(line, stored.get(line.productId) ?? null)]),
    ),
  };
};
