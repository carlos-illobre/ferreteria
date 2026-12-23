// The invented past sales of Reportes (CU-16, RF-RE-01, RF-RE-05) for `pnpm dev:full` and the end-to-end tests: one
// sale every three days from the start of last year until 31 days before the seed's day, so the year's bars and the
// comparisons have something; none in the last 30 days, where Inventario's progress and suggestions look. Written as
// Vender writes them (the cost of each line when sold, ADR-0039 §2); counter sales, no stock taken.
import type { Kysely } from "kysely";
import { businessDay } from "@backend/app/businessDay";
import { addDays } from "@modules/es-ar/shared/addDays";
import { daysBetween } from "@modules/es-ar/shared/daysBetween";
import { paymentMethodIds } from "@shared/sell/schemas";
import type { PaymentMethodId } from "@shared/sell/types";
import type { Database } from "../schema";
import { commonIds } from "./commonIds";

const id = (n: number): string => `00000000-0000-7000-8000-4e90${String(n).padStart(8, "0")}`;
const { products } = commonIds;

// [productId, unit price in pesos], taken in turns; the cost is two thirds of the price.
const goods: [string, number][] = [
  [products.cable, 1615.35],
  [products.silicone, 5693.93],
  [products.cuttingDisc, 2578.3],
  [products.contactCement, 5008.38],
  [products.tape, 3990.15],
];
// Counter sales are never on account.
const methods = paymentMethodIds.filter((method) => method !== "account");

const saleOf = (n: number, day: string) => {
  const [productId, price] = goods[n % goods.length] as [string, number];
  const quantity = 1 + (n % 4);
  const soldAt = new Date(`${day}T${String(9 + (n % 9)).padStart(2, "0")}:20:00-03:00`).toISOString();
  return {
    sale: {
      ...{
        id: id(n),
        sold_at: soldAt,
        day,
        is_paper: 0 as const,
        payment_method: methods[n % methods.length] as PaymentMethodId,
      },
      ...{ invoice_type: n % 4 === 0 ? ("A" as const) : ("B" as const), customer_id: null, surcharge_e2: 0 },
      ...{
        total_cents: Math.ceil(price * quantity) * 100,
        voided_at: null,
        void_reason: null,
        created_at: soldAt,
      },
    },
    line: {
      ...{
        id: id(100_000 + n),
        sale_id: id(n),
        position: 0,
        product_id: productId,
        quantity_milli: quantity * 1000,
      },
      ...{
        unit_price_e4: Math.round(price * 10_000),
        unit_cost_e4: Math.round(price * 6600),
        markup_e2: 5000,
      },
      ...{ is_manual_price: 0 as const, supplier_discount_e2: null },
    },
  };
};

export const seed = async (db: Kysely<Database>, clock: Date): Promise<void> => {
  const today = businessDay(clock);
  const first = `${Number(today.slice(0, 4)) - 1}-01-01`;
  const count = Math.floor(daysBetween(first, addDays(today, -31)) / 3) + 1;
  const sales = Array.from({ length: count }, (_, n) => saleOf(n, addDays(first, n * 3)));
  for (const { sale, line } of sales) {
    await db.insertInto("sale").values(sale).execute();
    await db.insertInto("sale_line").values(line).execute();
  }
};
