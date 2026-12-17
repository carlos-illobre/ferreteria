// CU-16, RF-RE-02 «deudas de clientes»: today, what every customer owes on account as Clientes says it (CU-14,
// RF-CC-04, RF-CC-05): the account sales not voided nor settled, their lines at today's price, less what payments
// already paid of each purchase. The price and the debt are the rules of shared/customers.
import type { Kysely } from "kysely";
import { lastOrderDiscounts } from "@backend/app/lastOrderDiscounts";
import type { Database } from "@backend/db/schema";
import { accountDebt } from "@shared/customers/accountDebt";
import type { AccountLine, CustomerAccount } from "@shared/customers/types";
import { dayMonth } from "@shared/dates/dayMonth";
import { priceFromCost } from "@shared/sell/priceFromCost";
import type { PriceFacts } from "@shared/sell/types";
import { fromE2 } from "@shared/units/fromE2";

type Db = Kysely<Database>;

const openSaleIds = (db: Db) =>
  db
    .selectFrom("sale")
    .select("id")
    .where("payment_method", "=", "account")
    .where("voided_at", "is", null)
    .where("id", "not in", db.selectFrom("account_imputation").select("sale_id").where("is_settled", "=", 1));

const openLines = (db: Db) =>
  db
    .selectFrom("sale_line as line")
    .innerJoin("sale", "sale.id", "line.sale_id")
    .select(["sale.customer_id", "sale.day", "line.product_id", "line.quantity_milli"])
    .select(["line.unit_price_e4", "line.unit_cost_e4", "line.markup_e2", "line.is_manual_price"])
    .where("sale.id", "in", openSaleIds(db))
    .execute();

type OpenLine = Awaited<ReturnType<typeof openLines>>[number];

const paidOf = (db: Db) =>
  db
    .selectFrom("account_imputation as paid")
    .innerJoin("sale", "sale.id", "paid.sale_id")
    .select(["sale.customer_id", "sale.day", "paid.amount_cents"])
    .where("sale.id", "in", openSaleIds(db))
    .execute();

const productsOf = async (db: Db, ids: string[]): Promise<Map<string, PriceFacts>> => {
  const rows = await db
    .selectFrom("product")
    .select(["id", "list_price_e4", "is_list_with_vat", "vat_rate_e2"])
    .where("id", "in", ids)
    .execute();
  const discounts = await lastOrderDiscounts(db, ids);
  return new Map(
    rows.map((row) => [
      row.id,
      {
        id: row.id,
        listPrice: (row.list_price_e4 ?? 0) / 10_000,
        listIncludesVat: row.is_list_with_vat === 1,
        vatRate: row.vat_rate_e2 / 100,
        lastOrderDiscount: fromE2(discounts.get(row.id) ?? null),
      },
    ]),
  );
};

// RF-CC-04 [OK]: a manual price rises with the product's cost since the sale (shared accountLinePrice).
const lineOf = (line: OpenLine, product: PriceFacts): AccountLine => {
  const takenPrice = line.unit_price_e4 / 10_000;
  const isManual = line.is_manual_price === 1;
  const today = priceFromCost(product, null, null).withVat;
  const rise = isManual && line.unit_cost_e4 !== 0 ? today / (line.unit_cost_e4 / 10_000) - 1 : 0;
  return {
    ...{
      date: dayMonth(line.day),
      productId: line.product_id,
      quantity: line.quantity_milli / 1000,
      takenPrice,
    },
    ...{ markup: (line.markup_e2 ?? 0) / 100, manualPrice: isManual ? takenPrice : null },
    costRise: Math.round(rise * 10_000) / 100,
  };
};

export const customersOweOf = async (db: Db): Promise<number> => {
  const [lines, paid] = await Promise.all([openLines(db), paidOf(db)]);
  const products = await productsOf(db, [...new Set(lines.map(({ product_id }) => product_id))]);
  const customers = [...new Set(lines.map(({ customer_id }) => customer_id))];
  return customers.reduce((sum, customer) => {
    const paidInPart: Record<string, number> = {};
    for (const each of paid.filter(({ customer_id }) => customer_id === customer))
      paidInPart[dayMonth(each.day)] = (paidInPart[dayMonth(each.day)] ?? 0) + each.amount_cents / 100;
    const own = lines.filter(({ customer_id }) => customer_id === customer);
    // accountDebt reads only the lines and what was paid of each purchase.
    const account = {
      lines: own.map((line) => lineOf(line, products.get(line.product_id) as PriceFacts)),
      paidInPart,
    };
    return sum + accountDebt(account as CustomerAccount, [...products.values()]);
  }, 0);
};
