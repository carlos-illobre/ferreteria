// GET /api/sell/sell (CU-09, CU-07): what Vender needs besides the products, which the device keeps (ADR-0029):
// the customers (RF-VE-03), the payment methods with their surcharge (RF-VE-04, RF-PR-11), the parameters that
// price the sale, the last order's discount of each supplier (RF-PR-08) and each product's last manual price
// with who typed it (RF-PR-05, RF-PR-10).
import type { Kysely } from "kysely";
import { businessDay } from "@backend/app/businessDay";
import type { Database } from "@backend/db/schema";
import { dayMonth } from "@shared/dates/dayMonth";
import { paymentMethodIds } from "@shared/sell/schemas";
import type { Customer, ManualPriceRecord, PaymentMethodId, SellScreenData } from "@shared/sell/types";
import { sellParams } from "./sellParams";

type Db = Kysely<Database>;

const paymentNames: Record<PaymentMethodId, string> = {
  cash: "Efectivo",
  mp: "Mercado Pago",
  transfer: "Transferencia",
  debit: "Débito",
  credit: "Crédito",
  account: "Cuenta corriente",
};

// Vender reads the debt from Clientes y cuenta corriente (GET /api/customers/debts, CU-14); a blocked customer no
// longer buys on account (RF-CC-06).
const customersOf = async (db: Db): Promise<Customer[]> => {
  const rows = await db
    .selectFrom("customer")
    .select(["id", "name", "invoice_type", "can_use_account", "blocked_at"])
    .orderBy("name")
    .execute();
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    invoiceType: row.invoice_type,
    canUseAccount: row.can_use_account === 1 && row.blocked_at === null,
    debt: null,
  }));
};

// RF-PR-08: the discount of the last order sent to each supplier, by its name (as products name it).
const supplierDiscountsOf = async (db: Db): Promise<Record<string, number>> => {
  const orders = await db
    .selectFrom("purchase_order")
    .innerJoin("supplier", "supplier.id", "purchase_order.supplier_id")
    .select(["supplier.name", "purchase_order.discount_e2"])
    .where("purchase_order.status", "in", ["sent", "partial", "received"])
    .orderBy("purchase_order.sent_day")
    .orderBy("purchase_order.created_at")
    .execute();
  return Object.fromEntries(orders.map(({ name, discount_e2 }) => [name, discount_e2 / 100]));
};

// The newest one of each product wins.
const manualPricesOf = async (db: Db): Promise<Record<string, ManualPriceRecord>> => {
  const rows = await db
    .selectFrom("manual_price")
    .innerJoin("authorized_user", "authorized_user.id", "manual_price.user_id")
    .select([
      "manual_price.product_id",
      "manual_price.price_e4",
      "manual_price.created_at",
      "authorized_user.email",
    ])
    .orderBy("manual_price.created_at")
    .orderBy("manual_price.id")
    .execute();
  return Object.fromEntries(
    rows.map((row) => [
      row.product_id,
      { price: row.price_e4 / 10_000, date: dayMonth(businessDay(new Date(row.created_at))), by: row.email },
    ]),
  );
};

export const sellScreen = async (db: Db): Promise<SellScreenData> => {
  const [params, customers, supplierDiscounts, manualPrices] = await Promise.all([
    sellParams(db),
    customersOf(db),
    supplierDiscountsOf(db),
    manualPricesOf(db),
  ]);
  const { surcharges, markups, roundMultiple, manualPriceThreshold, unitSteps } = params;
  return {
    customers,
    paymentMethods: paymentMethodIds.map((id) => ({ id, name: paymentNames[id], surcharge: surcharges[id] })),
    settings: { markups, roundMultiple, manualPriceThreshold, unitSteps, supplierDiscounts },
    manualPrices,
  };
};
