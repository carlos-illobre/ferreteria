// GET /api/sales/accountPaid?saleId= (CU-10, RF-VE-08): what was paid of a purchase on account and not given back yet,
// the newest payment first, and what a unit of each line the customer has counts for: still owed, today's price
// (RF-CC-04); paid in full, its share of what was paid, since its price no longer moves (RF-CC-05).
import type { Kysely } from "kysely";
import { accountLinePrice } from "@shared/customers/accountLinePrice";
import type { AccountProduct } from "@shared/customers/types";
import { sumBy } from "@shared/arrays/sumBy";
import type { AccountPaid, PaidPart } from "@shared/sales/types";
import { accountLineOf } from "@backend/app/accountLineOf";
import { accountProducts } from "@backend/app/accountProducts";
import { openSales, type OpenSale } from "@backend/app/openSales";
import type { Database } from "@backend/db/schema";
import { saleLines } from "./saleLines";

type Db = Kysely<Database>;

const paymentsLeft = async (db: Db, saleId: string): Promise<PaidPart[]> => {
  const [paid, back] = await Promise.all([
    db
      .selectFrom("account_imputation as part")
      .innerJoin("account_payment as payment", "payment.id", "part.payment_id")
      .select(["payment.id", "payment.payment_method", "part.amount_cents"])
      .where("part.sale_id", "=", saleId)
      .orderBy("payment.created_at", "desc")
      .orderBy("payment.id", "desc")
      .execute(),
    db
      .selectFrom("account_refund")
      .select(["payment_id", "amount_cents"])
      .where("sale_id", "=", saleId)
      .execute(),
  ]);
  return paid
    .map(({ id, payment_method, amount_cents }) => {
      const given = sumBy(
        back.filter(({ payment_id }) => payment_id === id),
        (each) => each.amount_cents,
      );
      return { paymentId: id, method: payment_method, amount: (amount_cents - given) / 100 };
    })
    .filter(({ amount }) => amount > 0);
};

const worthToday = async (db: Db, sale: OpenSale): Promise<AccountPaid["worth"]> => {
  const products = await accountProducts(
    db,
    sale.lines.map(({ productId }) => productId),
  );
  return Object.fromEntries(
    sale.lines.map((line) => {
      const product = products.find(({ id }) => id === line.productId) as AccountProduct;
      return [line.id, accountLinePrice(accountLineOf(sale, line, product), product)];
    }),
  );
};

const shareOfPaid = async (db: Db, saleId: string, paid: number): Promise<AccountPaid["worth"]> => {
  const lines = await saleLines(db, saleId);
  const value = sumBy(lines, (line) => line.unitPriceE4 * line.leftMilli) / 1000;
  return Object.fromEntries(lines.map((line) => [line.id, (paid * line.unitPriceE4) / value]));
};

export const accountPaid = async (db: Db, saleId: string): Promise<AccountPaid> => {
  const payments = await paymentsLeft(db, saleId);
  const sale = await db.selectFrom("sale").select("customer_id").where("id", "=", saleId).executeTakeFirst();
  if (!payments.length || !sale) return { payments: [], worth: {} };
  const open = (await openSales(db, sale.customer_id)).find(({ id }) => id === saleId);
  const paid = sumBy(payments, ({ amount }) => amount);
  return { payments, worth: await (open ? worthToday(db, open) : shareOfPaid(db, saleId, paid)) };
};
