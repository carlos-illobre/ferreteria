// The invented sales of Ventas del día y caja (CU-10, RF-VE-12) for `pnpm dev:full` and the end-to-end tests: three
// sales of the seed's day on the common products, written as Vender writes them (the lines' sum rounded up to the
// $ 1000 multiple, RF-PR-06; no surcharge for these payment methods); the cash register is still to be opened, and the
// one of two days ago was left open: the first sale of the day closes it by itself (RF-VE-09). Their stock was counted after them (the common counts), so none is taken here.
import { addDays } from "@modules/es-ar/shared/addDays";
import type { Kysely } from "kysely";
import { businessDay } from "@backend/app/businessDay";
import type { PaymentMethodId } from "@shared/sell/types";
import type { Database } from "../schema";
import { commonIds } from "./commonIds";

const id = (n: number): string => `00000000-0000-7000-8000-5a1e${String(n).padStart(8, "0")}`;
const { products } = commonIds;

interface SeedSale {
  n: number;
  time: string;
  paymentMethod: PaymentMethodId;
  // [productId, quantity, unit price in pesos]
  lines: [string, number, number][];
  // The lines' sum, rounded up.
  total: number;
}

const sales: SeedSale[] = [
  { n: 1, time: "09:12", paymentMethod: "cash", lines: [[products.silicone, 2, 5693.93]], total: 12_000 },
  {
    ...{ n: 2, time: "10:47", paymentMethod: "debit", total: 37_000 },
    lines: [
      [products.cable, 10, 2153.8],
      [products.contactCement, 3, 5008.38],
    ],
  },
  { n: 3, time: "11:30", paymentMethod: "mp", lines: [[products.cuttingDisc, 10, 2578.3]], total: 26_000 },
];

export const seed = async (db: Kysely<Database>, clock: Date): Promise<void> => {
  const day = businessDay(clock);
  const leftOpen = addDays(day, -2);
  await db
    .insertInto("cash_register")
    .values({
      ...{ day: leftOpen, opened_at: new Date(`${leftOpen}T08:30:00-03:00`).toISOString() },
      ...{ opened_by: commonIds.users[1], change_cents: 2_000_000, closed_at: null, closed_by: null },
      ...{ opening_sale_id: null, auto_closed_at: null, auto_written_at: null, auto_closing_sale_id: null },
    })
    .execute();
  for (const sale of sales) {
    const soldAt = new Date(`${day}T${sale.time}:00-03:00`).toISOString();
    await db
      .insertInto("sale")
      .values({
        ...{ id: id(sale.n), sold_at: soldAt, day, is_paper: 0, payment_method: sale.paymentMethod },
        ...{ invoice_type: "B", customer_id: null, surcharge_e2: 0, total_cents: sale.total * 100 },
        ...{ voided_at: null, void_reason: null, created_at: soldAt },
        ...{ charged_by: commonIds.users[0], loaded_by: null },
      })
      .execute();
    await db
      .insertInto("sale_line")
      .values(
        sale.lines.map(([productId, quantity, price], position) => ({
          ...{ id: id(sale.n * 100 + position), sale_id: id(sale.n), position, product_id: productId },
          ...{ quantity_milli: quantity * 1000, unit_price_e4: Math.round(price * 10_000) },
          ...{ unit_cost_e4: Math.round(price * 6600), markup_e2: 5000, is_manual_price: 0 as const },
          supplier_discount_e2: null,
        })),
      )
      .execute();
  }
};
