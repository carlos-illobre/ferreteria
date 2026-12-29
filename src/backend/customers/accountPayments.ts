// CU-14, RF-CC-03, RF-CC-05: the payments to a customer's account, newest first, each with what it paid off: the
// purchases it touched, oldest first, whether one of them is still owed in part, and what was given back of it (RF-VE-08).
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import { groupBy } from "@shared/arrays/groupBy";
import { sumBy } from "@shared/arrays/sumBy";
import { coveredText } from "@shared/customers/coveredText";
import type { AccountPayment } from "@shared/customers/types";
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";

type Db = Kysely<Database>;

const paymentsOf = (db: Db, customerId: string) =>
  db
    .selectFrom("account_payment")
    .select(["id", "day", "amount_cents", "payment_method"])
    .where("customer_id", "=", customerId)
    .orderBy("created_at", "desc")
    .orderBy("id", "desc")
    .execute();

const imputationsOf = (db: Db, customerId: string) =>
  db
    .selectFrom("account_payment as payment")
    .innerJoin("account_imputation as part", "part.payment_id", "payment.id")
    .innerJoin("sale", "sale.id", "part.sale_id")
    .select(["part.payment_id", "part.is_settled", "sale.day"])
    .where("payment.customer_id", "=", customerId)
    .orderBy("sale.day")
    .orderBy("sale.created_at")
    .execute();

const refundsOf = (db: Db, customerId: string) =>
  db
    .selectFrom("account_payment as payment")
    .innerJoin("account_refund as back", "back.payment_id", "payment.id")
    .select(["back.payment_id", "back.day", "back.amount_cents"])
    .where("payment.customer_id", "=", customerId)
    .orderBy("back.created_at")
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

// Put together once: going over them all for each payment holds the server for seconds (RNF-20).
const byPayment = <Row extends { payment_id: string }>(rows: Row[]): ((paymentId: string) => Row[]) => {
  const groups = groupBy(rows, ({ payment_id }) => payment_id);
  return (paymentId) => groups.get(paymentId) ?? [];
};

export const accountPayments = async (db: Db, customerId: string): Promise<AccountPayment[]> => {
  const [payments, imputations, refunds] = await Promise.all([
    paymentsOf(db, customerId),
    imputationsOf(db, customerId),
    refundsOf(db, customerId),
  ]);
  const imputationsOfPayment = byPayment(imputations);
  const refundsOfPayment = byPayment(refunds);
  return payments.map((payment) => ({
    date: dayMonth(payment.day),
    amount: payment.amount_cents / 100,
    method: payment.payment_method,
    covered: coveredOf(imputationsOfPayment(payment.id)) + refundText(refundsOfPayment(payment.id)),
  }));
};
