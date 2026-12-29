// CU-14, RF-CC-03, RF-CC-05: the payments to the accounts, newest first, each with what it paid off: the purchases
// it touched, oldest first, whether one of them is still owed in part, and what was given back of it (RF-VE-08).
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import { sumBy } from "@shared/arrays/sumBy";
import { coveredText } from "@shared/customers/coveredText";
import type { AccountPayment } from "@shared/customers/types";
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";

type Db = Kysely<Database>;

export interface PaymentOf extends AccountPayment {
  customerId: string;
  // The business day it was paid.
  day: string;
}

const paymentsOf = (db: Db, customerId: string | null) =>
  db
    .selectFrom("account_payment")
    .selectAll()
    .$if(customerId !== null, (query) => query.where("customer_id", "=", customerId))
    .orderBy("created_at", "desc")
    .orderBy("id", "desc")
    .execute();

const imputationsOf = (db: Db, paymentIds: string[]) =>
  db
    .selectFrom("account_imputation")
    .innerJoin("sale", "sale.id", "account_imputation.sale_id")
    .select(["account_imputation.payment_id", "account_imputation.is_settled", "sale.day"])
    .where("account_imputation.payment_id", "in", paymentIds)
    .orderBy("sale.day")
    .orderBy("sale.created_at")
    .execute();

const refundsOf = (db: Db, paymentIds: string[]) =>
  db
    .selectFrom("account_refund")
    .select(["payment_id", "day", "amount_cents"])
    .where("payment_id", "in", paymentIds)
    .orderBy("created_at")
    .execute();

type RefundRow = Awaited<ReturnType<typeof refundsOf>>[number];

// «Se devolvieron $ 12.000 el 17/12», a day each.
const refundText = (refunds: RefundRow[]): string =>
  [...new Set(refunds.map(({ day }) => day))]
    .map((day) => {
      const cents = sumBy(
        refunds.filter((each) => each.day === day),
        (each) => each.amount_cents,
      );
      return `. Se devolvieron ${formatMoney(cents / 100)} el ${dayMonth(day)}`;
    })
    .join("");

type ImputationRow = Awaited<ReturnType<typeof imputationsOf>>[number];

const coveredOf = (imputations: ImputationRow[]): string =>
  coveredText(
    [...new Set(imputations.map(({ day }) => dayMonth(day)))],
    imputations.some(({ is_settled }) => is_settled === 0),
  );

export const accountPayments = async (db: Db, customerId: string | null): Promise<PaymentOf[]> => {
  const payments = await paymentsOf(db, customerId);
  if (!payments.length) return [];
  const ids = payments.map(({ id }) => id);
  const [imputations, refunds] = await Promise.all([imputationsOf(db, ids), refundsOf(db, ids)]);
  return payments.map((payment) => ({
    customerId: payment.customer_id,
    day: payment.day,
    date: dayMonth(payment.day),
    amount: payment.amount_cents / 100,
    method: payment.payment_method,
    covered:
      coveredOf(imputations.filter(({ payment_id }) => payment_id === payment.id)) +
      refundText(refunds.filter(({ payment_id }) => payment_id === payment.id)),
  }));
};
