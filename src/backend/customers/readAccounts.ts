// CU-14, RF-CC-02, RF-CC-04, RF-CC-05: the customers' accounts as Clientes and Cliente show them: what each took
// on account and still owes, priced today, and what its list row says. One customer's, or all. Its payments, which only
// its own screen shows, are apart (accountPayments): they grow with every one ever made (RNF-20).
import type { Kysely, Selectable } from "kysely";
import { businessDay } from "@backend/app/businessDay";
import { fileUrl } from "@backend/app/fileUrl";
import { openAccounts, type OpenAccounts } from "@backend/app/openAccounts";
import type { Database } from "@backend/db/schema";
import { initialsOf } from "@shared/customers/initialsOf";
import type { AccountProduct, CustomerAccount } from "@shared/customers/types";
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import { lastDays, type LastDays } from "./lastDays";
import { lastPurchaseText } from "./lastPurchaseText";
import { owingDays } from "./owingDays";

type CustomerRow = Selectable<Database["customer"]>;
export type AccountWithoutPayments = Omit<CustomerAccount, "payments">;

export interface Accounts {
  accounts: AccountWithoutPayments[];
  products: AccountProduct[];
}

interface Facts {
  open: OpenAccounts["byCustomer"];
  last: LastDays;
  today: string;
}

const nothingOwed = { sales: [], lines: [], paidInPart: {}, debt: 0 };

const accountOf = (row: CustomerRow, { open, last, today }: Facts): AccountWithoutPayments => {
  const { sales, lines, paidInPart, debt } = open.get(row.id) ?? nothingOwed;
  const fields = {
    ...{ name: row.name, description: row.description, logoUrl: fileUrl(row.logo_hash) },
    ...{ invoiceType: row.invoice_type, cuit: row.cuit, canUseAccount: row.can_use_account === 1 },
  };
  return {
    customer: {
      ...{ ...fields, id: row.id, initials: initialsOf(row.name), isBlocked: row.blocked_at !== null, debt },
      lastPurchase: lastPurchaseText(last.bought.get(row.id) ?? null, today),
      daysWithoutPaying: owingDays({ oldest: sales[0]?.day, lastPaid: last.paid.get(row.id), today }),
    },
    lines,
    paidInPart,
    blockedSince: row.blocked_at === null ? null : dayMonth(businessDay(new Date(row.blocked_at))),
  };
};

export const readAccounts = async (
  db: Kysely<Database>,
  now: Date,
  customerId: string | null,
): Promise<Accounts> => {
  const [rows, { byCustomer, products }, last] = await Promise.all([
    db
      .selectFrom("customer")
      .selectAll()
      .$if(customerId !== null, (query) => query.where("id", "=", customerId))
      .orderBy("name")
      .execute(),
    openAccounts(db, customerId),
    lastDays(db, customerId),
  ]);
  const facts = { open: byCustomer, last, today: businessDay(now) };
  return { accounts: rows.map((row) => accountOf(row, facts)), products };
};
