// CU-14, RF-CC-04, RF-CC-05: the account sales a customer still owes (not voided, not settled by a payment), oldest
// first, with their lines as they were sold, without what came back (RF-VE-08), and what payments already paid of each,
// less what was given back.
// One that came back whole is not owed.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import { groupBy } from "@shared/arrays/groupBy";
import { sumBy } from "@shared/arrays/sumBy";
import type { SoldBy } from "@shared/sell/types";
import { chosenUnit } from "./chosenUnit";

type Db = Kysely<Database>;

export interface OpenSaleLine {
  id: string;
  productId: string;
  quantityMilli: number;
  unitPriceE4: number;
  unitCostE4: number;
  // The supplier's discount that cost has, in hundredths of a percent; null: recorded before it was kept, the product's own.
  costDiscountE2: number | null;
  // The person accepted the one Vender offers (RF-PR-08).
  isDiscountAccepted: boolean;
  markupE2: number | null;
  isManualPrice: boolean;
  // The unit of its quantity and its prices (RF-VE-18); empty: as the list says.
  soldBy: SoldBy;
}

export interface OpenSale {
  id: string;
  customerId: string;
  day: string;
  // In pesos: what payments paid of it so far (RF-CC-05).
  paid: number;
  lines: OpenSaleLine[];
}

// One customer's, or every customer's.
const salesOf = (db: Db, customerId: string | null) =>
  db
    .selectFrom("sale")
    .select(["id", "customer_id", "day"])
    .where("payment_method", "=", "account")
    .where("voided_at", "is", null)
    .where("customer_id", "is not", null)
    .$if(customerId !== null, (query) => query.where("customer_id", "=", customerId))
    // Asked sale by sale: a list of the settled ones would go over every payment of the shop for one customer (RNF-20).
    .where(({ exists, not, selectFrom }) =>
      not(
        exists(
          selectFrom("account_imputation as part")
            .select("part.sale_id")
            .whereRef("part.sale_id", "=", "sale.id")
            .where("part.is_settled", "=", 1),
        ),
      ),
    )
    .orderBy("day")
    .orderBy("created_at")
    .orderBy("id")
    .$narrowType<{ customer_id: string }>()
    .execute();

const linesOf = (db: Db, saleIds: string[]) =>
  db
    .selectFrom("sale_line")
    .select((eb) =>
      eb
        .selectFrom("sale_return_line as back")
        .select((sum) => sum.fn.sum<number | string | null>("back.quantity_milli").as("milli"))
        .whereRef("back.sale_line_id", "=", "sale_line.id")
        .as("returned_milli"),
    )
    .select(["id", "sale_id", "product_id", "quantity_milli", "unit_price_e4", "unit_cost_e4", "markup_e2"])
    .select(["is_manual_price", "supplier_discount_e2", "cost_discount_e2", "unit", "unit_content_milli"])
    .where("sale_id", "in", saleIds)
    .orderBy("sale_id")
    .orderBy("position")
    .execute();

// What was given back takes away (RF-VE-08).
const paidOf = async (db: Db, saleIds: string[]) => {
  const amountsIn = (table: "account_imputation" | "account_refund") =>
    db.selectFrom(table).select(["sale_id", "amount_cents"]).where("sale_id", "in", saleIds).execute();
  const [paid, back] = await Promise.all([amountsIn("account_imputation"), amountsIn("account_refund")]);
  return [...paid, ...back.map((each) => ({ ...each, amount_cents: -each.amount_cents }))];
};

export const openSales = async (db: Db, customerId: string | null): Promise<OpenSale[]> => {
  const sales = await salesOf(db, customerId);
  const ids = sales.map(({ id }) => id);
  if (!ids.length) return [];
  const [lines, paid] = await Promise.all([linesOf(db, ids), paidOf(db, ids)]);
  const linesBySale = groupBy(lines, (line) => line.sale_id);
  const paidBySale = groupBy(paid, (each) => each.sale_id);
  const open = sales.map((sale) => ({
    id: sale.id,
    customerId: sale.customer_id,
    day: sale.day,
    paid: sumBy(paidBySale.get(sale.id) ?? [], (each) => each.amount_cents) / 100,
    lines: (linesBySale.get(sale.id) ?? [])
      .map((line) => ({
        id: line.id,
        productId: line.product_id,
        quantityMilli: line.quantity_milli - Number(line.returned_milli ?? 0),
        unitPriceE4: line.unit_price_e4,
        unitCostE4: line.unit_cost_e4,
        // Recorded before the usual one was kept: the one that came.
        costDiscountE2: line.cost_discount_e2 ?? line.supplier_discount_e2,
        isDiscountAccepted: line.supplier_discount_e2 !== null,
        markupE2: line.markup_e2,
        isManualPrice: line.is_manual_price === 1,
        soldBy: chosenUnit(line),
      }))
      .filter(({ quantityMilli }) => quantityMilli > 0),
  }));
  return open.filter((sale) => sale.lines.length > 0);
};
