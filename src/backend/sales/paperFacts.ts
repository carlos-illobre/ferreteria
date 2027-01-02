// RF-VE-05: what a day of paper sales needs checked before it is written: the day within the days back of
// Administración, products that exist and are for sale (RF-VE-06) with what each cost that day (ADR-0039 §2), and
// on account a customer who can take it (RF-VE-04, RF-CC-06). Read before the transaction: none of it is written.
import type { Kysely } from "kysely";
import { ApiError } from "@modules/request-guard/server/apiError";
import { businessDay } from "@backend/app/businessDay";
import { dayEnd } from "@backend/app/dayEnd";
import { listAt } from "@backend/app/listAt";
import { readParams } from "@backend/app/readParams";
import { sellProducts, type SellProduct } from "@backend/app/sellProducts";
import type { Database } from "@backend/db/schema";
import { addDays } from "@modules/es-ar/shared/addDays";
import type { PaperSales } from "@shared/sales/types";
import { priceFactsFor } from "@shared/sell/priceFactsFor";
import { priceFromCost } from "@shared/sell/priceFromCost";

type Db = Kysely<Database>;

const dayInReach = async (db: Db, day: string, now: Date): Promise<void> => {
  const today = businessDay(now);
  const back = (await readParams(db)).paperDays / 10_000;
  if (day > today || day < addDays(today, -back))
    throw new ApiError(
      400,
      "paper_day_out_of_reach",
      "Paper sales go up to the days back of Administración.",
    );
};

export interface PaperCost {
  // With VAT, of what the list says (RF-VE-18: perSaleUnit).
  cost: number;
  // The supplier's discount it has, in % (RF-CC-04).
  discount: number;
  product: SellProduct;
}

// By the product's id: at the list, and the last order, the day ended with.
const costs = async (db: Db, ids: string[], day: string): Promise<Map<string, PaperCost>> => {
  const found = new Map<string, PaperCost>();
  for (const [id, product] of await sellProducts(db, ids)) {
    const listed = priceFactsFor({}, product);
    const then = { ...listed, ...(await listAt(db, listed, dayEnd(day))) };
    const discount = then.lastOrderDiscount ?? 0;
    found.set(id, { cost: priceFromCost(then, null, discount).withVat, discount, product });
  }
  return found;
};

const accountsAllowed = async (db: Db, { sales }: PaperSales): Promise<void> => {
  const ids = sales.flatMap(({ customerId }) => (customerId ? [customerId] : []));
  const found = ids.length
    ? await db
        .selectFrom("customer")
        .select(["id", "can_use_account", "blocked_at"])
        .where("id", "in", ids)
        .execute()
    : [];
  if (found.length < new Set(ids).size)
    throw new ApiError(404, "customer_not_found", "A customer does not exist.");
  const mayUse = (id: string | null): boolean =>
    found.some((row) => row.id === id && row.can_use_account === 1 && row.blocked_at === null);
  if (sales.some((sale) => sale.paymentMethod === "account" && !mayUse(sale.customerId)))
    throw new ApiError(409, "account_not_allowed", "Only a customer who can use the account buys on it.");
};

export const paperFacts = async (db: Db, paper: PaperSales, now: Date): Promise<Map<string, PaperCost>> => {
  await dayInReach(db, paper.day, now);
  await accountsAllowed(db, paper);
  const ids = [...new Set(paper.sales.flatMap(({ lines }) => lines.map(({ productId }) => productId)))];
  return costs(db, ids, paper.day);
};
