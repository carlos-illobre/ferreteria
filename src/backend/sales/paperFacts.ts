// RF-VE-05: what a day of paper sales needs checked before it is written: the day within the days back of
// Administración, products that exist and are for sale (RF-VE-06) with what each costs now (ADR-0039 §2), and
// on account a customer who can take it (RF-VE-04, RF-CC-06). Read before the transaction: none of it is written.
import type { Kysely } from "kysely";
import { ApiError } from "@backend/app/apiError";
import { businessDay } from "@backend/app/businessDay";
import { lastOrderDiscounts } from "@backend/app/lastOrderDiscounts";
import { readParams } from "@backend/app/readParams";
import type { Database } from "@backend/db/schema";
import { addDays } from "@shared/dates/addDays";
import type { PaperSales } from "@shared/sales/types";
import { priceFromCost } from "@shared/sell/priceFromCost";
import { fromE2 } from "@shared/units/fromE2";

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

// The product's cost with VAT, by its id.
const costs = async (db: Db, ids: string[]): Promise<Map<string, number>> => {
  const [rows, discounts] = await Promise.all([
    db
      .selectFrom("product")
      .select(["id", "status", "list_price_e4", "is_list_with_vat", "vat_rate_e2"])
      .where("id", "in", ids)
      .execute(),
    lastOrderDiscounts(db, ids),
  ]);
  if (rows.length < ids.length) throw new ApiError(404, "product_not_found", "A product does not exist.");
  if (rows.some(({ status }) => status === "notForSale"))
    throw new ApiError(409, "not_for_sale", "A product of the sales is not for sale.");
  return new Map(
    rows.map((row) => {
      const facts = {
        listPrice: (row.list_price_e4 ?? 0) / 10_000,
        listIncludesVat: row.is_list_with_vat === 1,
      };
      const more = {
        vatRate: row.vat_rate_e2 / 100,
        lastOrderDiscount: fromE2(discounts.get(row.id) ?? null),
      };
      return [row.id, priceFromCost({ id: row.id, ...facts, ...more }, null, null).withVat];
    }),
  );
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

export const paperFacts = async (db: Db, paper: PaperSales, now: Date): Promise<Map<string, number>> => {
  await dayInReach(db, paper.day, now);
  await accountsAllowed(db, paper);
  const ids = [...new Set(paper.sales.flatMap(({ lines }) => lines.map(({ productId }) => productId)))];
  return costs(db, ids);
};
