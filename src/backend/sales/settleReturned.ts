// RF-VE-08, RF-CC-05: a return of a sale on account that leaves nothing to pay of what the customer keeps, since a payment
// already covered it: the sale is settled, as one paid in full, and its price no longer moves.
import type { Transaction } from "kysely";
import { accountProducts } from "@backend/app/accountProducts";
import { openSales } from "@backend/app/openSales";
import { saleDebt } from "@backend/app/saleDebt";
import type { Database } from "@backend/db/schema";
import { isPurchasePaid } from "@shared/customers/isPurchasePaid";

export const settleReturned = async (
  trx: Transaction<Database>,
  sale: { id: string; customerId: string | null },
): Promise<void> => {
  if (sale.customerId === null) return;
  const open = (await openSales(trx, sale.customerId)).find(({ id }) => id === sale.id);
  if (!open?.paid) return;
  const products = await accountProducts(
    trx,
    open.lines.map(({ productId }) => productId),
  );
  if (!isPurchasePaid({ date: open.day, debt: saleDebt(open, products), paid: 0 })) return;
  await trx.updateTable("account_imputation").set({ is_settled: 1 }).where("sale_id", "=", open.id).execute();
};
