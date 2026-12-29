// POST /api/customers/charge (CU-14, RF-CC-03, RF-CC-05; ADR-0027 §3): a payment to a customer's account, all or
// part of what it owes today, never more (what it owes may have gone down since the screen asked). It pays the oldest purchases first: one paid in full leaves the account (settled: its
// price no longer moves), one paid in part keeps what was paid. Sent 5 s after «Cobrar», with its Idempotency-Key.
import type { Context } from "hono";
import type { Transaction } from "kysely";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { AppEnv } from "@backend/app/appEnv";
import { businessDay } from "@backend/app/businessDay";
import { newId } from "@backend/app/newId";
import { forUpdate } from "@backend/db/dialect";
import type { Database } from "@backend/db/schema";
import { sumBy } from "@shared/arrays/sumBy";
import { imputePayment } from "@shared/customers/imputePayment";
import { isMoreThanOwed } from "@shared/customers/isMoreThanOwed";
import { isPurchasePaid } from "@shared/customers/isPurchasePaid";
import type { ChargeAccount, CustomerAccount } from "@shared/customers/types";
import { toCents } from "@shared/units/toCents";
import { accountProducts } from "@backend/app/accountProducts";
import { openSales } from "@backend/app/openSales";
import { customerNotFound, readAccount } from "./readAccount";
import { saleDebt } from "@backend/app/saleDebt";

interface Imputed {
  saleId: string;
  paid: number;
  isSettled: boolean;
}

// Read, then write: the customer's row is locked while its debt is read and the payment imputed (ADR-0022 §5).
const imputed = async (
  trx: Transaction<Database>,
  { customerId, amount }: ChargeAccount,
): Promise<Imputed[]> => {
  const customer = await forUpdate(
    trx.selectFrom("customer").select("id").where("id", "=", customerId),
  ).executeTakeFirst();
  if (!customer) throw customerNotFound();
  const sales = await openSales(trx, customerId);
  const products = await accountProducts(trx, [
    ...new Set(sales.flatMap(({ lines }) => lines.map((l) => l.productId))),
  ]);
  const debts = sales.map((sale) => ({ saleId: sale.id, date: sale.day, debt: saleDebt(sale, products) }));
  const owed = sumBy(debts, ({ debt }) => debt);
  if (owed === 0) throw new ApiError(409, "nothing_owed", "The customer owes nothing.");
  if (isMoreThanOwed(amount, owed))
    throw new ApiError(409, "debt_changed", "The customer owes less than what was paid.");
  const touched = imputePayment(debts, amount)
    .filter(({ paid }) => paid > 0)
    .map((each) => ({ saleId: each.saleId, paid: each.paid, isSettled: isPurchasePaid(each) }));
  return touched;
};

export const chargeAccount = async (c: Context<AppEnv>, charge: ChargeAccount): Promise<CustomerAccount> => {
  const { db, clock } = c.var;
  const now = clock();
  await db.transaction().execute(async (trx) => {
    const touched = await imputed(trx, charge);
    const paymentId = newId(now);
    await trx
      .insertInto("account_payment")
      .values({
        ...{ id: paymentId, customer_id: charge.customerId, amount_cents: toCents(charge.amount) },
        ...{ payment_method: charge.method, created_at: now.toISOString(), day: businessDay(now) },
      })
      .execute();
    await trx
      .insertInto("account_imputation")
      .values(
        touched.map(({ saleId, paid, isSettled }) => ({
          ...{ payment_id: paymentId, sale_id: saleId, amount_cents: toCents(paid) },
          is_settled: isSettled ? (1 as const) : (0 as const),
        })),
      )
      .execute();
  });
  return readAccount(db, now, charge.customerId);
};
