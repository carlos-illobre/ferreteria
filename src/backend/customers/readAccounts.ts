// CU-14, RF-CC-02, RF-CC-04, RF-CC-05: the customers' accounts as Clientes and Cliente show them: what each took
// on account and still owes, priced today, its payments and what its list row says. One customer's, or all.
import type { Kysely, Selectable } from "kysely";
import { businessDay } from "@backend/app/businessDay";
import { fileUrl } from "@backend/app/fileUrl";
import type { Database } from "@backend/db/schema";
import { accountDebt } from "@shared/customers/accountDebt";
import { initialsOf } from "@shared/customers/initialsOf";
import type { AccountProduct, CustomerAccount } from "@shared/customers/types";
import { dayMonth } from "@shared/dates/dayMonth";
import { accountLineOf } from "./accountLineOf";
import { accountPayments, type PaymentOf } from "./accountPayments";
import { accountProducts } from "./accountProducts";
import { lastPurchaseText } from "./lastPurchaseText";
import { openSales, type OpenSale } from "./openSales";
import { owingDays } from "./owingDays";

type Db = Kysely<Database>;
type CustomerRow = Selectable<Database["customer"]>;

export interface Accounts {
  accounts: CustomerAccount[];
  products: AccountProduct[];
}

interface Facts {
  sales: OpenSale[];
  payments: PaymentOf[];
  products: AccountProduct[];
  lastDays: Map<string, string>;
  today: string;
}

// RF-CC-02: the last day each customer bought, on account or not.
const lastDaysOf = async (db: Db, customerId: string | null): Promise<Map<string, string>> => {
  const rows = await db
    .selectFrom("sale")
    .select(["customer_id", "day"])
    .where("voided_at", "is", null)
    .where("customer_id", "is not", null)
    .$if(customerId !== null, (query) => query.where("customer_id", "=", customerId))
    .orderBy("day")
    .$narrowType<{ customer_id: string }>()
    .execute();
  return new Map(rows.map(({ customer_id, day }) => [customer_id, day]));
};

// The lines newest first (the account keeps the oldest last); what was paid of a purchase, by its date.
const linesOf = (
  sales: OpenSale[],
  products: AccountProduct[],
): Pick<CustomerAccount, "lines" | "paidInPart"> => {
  const productOf = (id: string): AccountProduct => products.find((each) => each.id === id) as AccountProduct;
  const paidInPart: Record<string, number> = {};
  for (const { day, paid } of sales.filter(({ paid }) => paid > 0))
    paidInPart[dayMonth(day)] = (paidInPart[dayMonth(day)] ?? 0) + paid;
  const lines = [...sales]
    .reverse()
    .flatMap((sale) => sale.lines.map((line) => accountLineOf(sale, line, productOf(line.productId))));
  return { lines, paidInPart };
};

const accountOf = (row: CustomerRow, facts: Facts): CustomerAccount => {
  const sales = facts.sales.filter(({ customerId }) => customerId === row.id);
  const payments = facts.payments.filter(({ customerId }) => customerId === row.id);
  const { lines, paidInPart } = linesOf(sales, facts.products);
  const fields = {
    ...{ name: row.name, description: row.description, logoUrl: fileUrl(row.logo_hash) },
    ...{ invoiceType: row.invoice_type, cuit: row.cuit, canUseAccount: row.can_use_account === 1 },
  };
  const account: CustomerAccount = {
    customer: {
      ...{
        ...fields,
        id: row.id,
        initials: initialsOf(row.name),
        isBlocked: row.blocked_at !== null,
        debt: 0,
      },
      lastPurchase: lastPurchaseText(facts.lastDays.get(row.id) ?? null, facts.today),
      daysWithoutPaying: owingDays({ sales, payments, today: facts.today }),
    },
    lines,
    payments: payments.map(({ date, amount, method, covered }) => ({ date, amount, method, covered })),
    paidInPart,
    blockedSince: row.blocked_at === null ? null : dayMonth(businessDay(new Date(row.blocked_at))),
  };
  return { ...account, customer: { ...account.customer, debt: accountDebt(account, facts.products) } };
};

export const readAccounts = async (db: Db, now: Date, customerId: string | null): Promise<Accounts> => {
  const [rows, sales, payments, lastDays] = await Promise.all([
    db
      .selectFrom("customer")
      .selectAll()
      .$if(customerId !== null, (query) => query.where("id", "=", customerId))
      .orderBy("name")
      .execute(),
    openSales(db, customerId),
    accountPayments(db, customerId),
    lastDaysOf(db, customerId),
  ]);
  const productIds = [...new Set(sales.flatMap(({ lines }) => lines.map(({ productId }) => productId)))];
  const products = await accountProducts(db, productIds);
  const facts = { sales, payments, products, lastDays, today: businessDay(now) };
  return { accounts: rows.map((row) => accountOf(row, facts)), products };
};
