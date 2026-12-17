// Tests only (ADR-0046): the server with the common invented products, and the sales Inventario's tests add on top.
import type { TestApp } from "@backend/app/testApp";
import { commonIds } from "@backend/db/seed/commonIds";

export const { products: ids, suppliers } = commonIds;

export interface SoldLine {
  productId: string;
  quantity: number;
}

// A sale of a business day with its lines; `isVoided` voids it (RF-VE-08).
export const addSale = async (
  { db }: TestApp,
  sale: { id: string; day: string; lines: SoldLine[]; isVoided?: boolean },
): Promise<void> => {
  await db
    .insertInto("sale")
    .values({
      id: sale.id,
      sold_at: `${sale.day}T15:00:00.000Z`,
      day: sale.day,
      is_paper: 0,
      payment_method: "cash",
      invoice_type: "B",
      customer_id: null,
      surcharge_e2: 0,
      total_cents: 100_000,
      voided_at: sale.isVoided ? `${sale.day}T16:00:00.000Z` : null,
      void_reason: sale.isVoided ? "Error" : null,
      created_at: `${sale.day}T15:00:00.000Z`,
    })
    .execute();
  await db
    .insertInto("sale_line")
    .values(
      sale.lines.map(({ productId, quantity }, position) => ({
        id: `${sale.id}-${position}`,
        sale_id: sale.id,
        position,
        product_id: productId,
        quantity_milli: quantity * 1000,
        unit_price_e4: 10_000_000,
        unit_cost_e4: 5_000_000,
        markup_e2: 10_000,
        is_manual_price: 0,
        supplier_discount_e2: null,
      })),
    )
    .execute();
};
