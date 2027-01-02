// GET /api/sell/sell (CU-09, CU-07): what Vender needs besides the products, which the device keeps (ADR-0029):
// the customers (RF-VE-03), the payment methods with their surcharge (RF-VE-04, RF-PR-11), the parameters that
// price the sale, the last order's discount of each supplier (RF-PR-08) and each product's last manual price
// with who typed it (RF-PR-05, RF-PR-10).
import type { Kysely } from "kysely";
import { businessDay } from "@backend/app/businessDay";
import { chosenUnit } from "@backend/app/chosenUnit";
import { saleCustomers } from "@backend/app/saleCustomers";
import type { Database } from "@backend/db/schema";
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import { paymentMethodNames } from "@shared/sell/paymentMethodNames";
import { paymentMethodIds } from "@shared/sell/schemas";
import type { ManualPriceRecord, SellScreenData } from "@shared/sell/types";
import { sellParams } from "./sellParams";

type Db = Kysely<Database>;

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
    // Of the line it was typed in, which says its unit (RF-VE-18).
    .leftJoin("sale_line", "sale_line.id", "manual_price.id")
    .select([
      "manual_price.product_id",
      "manual_price.price_e4",
      "manual_price.created_at",
      "authorized_user.email",
      "sale_line.unit",
      "sale_line.unit_content_milli",
    ])
    .orderBy("manual_price.created_at")
    .orderBy("manual_price.id")
    .execute();
  return Object.fromEntries(
    rows.map((row) => [
      row.product_id,
      {
        price: row.price_e4 / 10_000,
        date: dayMonth(businessDay(new Date(row.created_at))),
        by: row.email,
        ...chosenUnit(row),
      },
    ]),
  );
};

export const sellScreen = async (db: Db): Promise<SellScreenData> => {
  const [params, customers, supplierDiscounts, manualPrices] = await Promise.all([
    sellParams(db),
    saleCustomers(db),
    supplierDiscountsOf(db),
    manualPricesOf(db),
  ]);
  const { surcharges, markups, roundMultiple, manualPriceThreshold, unitSteps } = params;
  return {
    customers,
    paymentMethods: paymentMethodIds.map((id) => ({
      id,
      name: paymentMethodNames[id],
      surcharge: surcharges[id],
    })),
    settings: { markups, roundMultiple, manualPriceThreshold, unitSteps, supplierDiscounts },
    manualPrices,
  };
};
