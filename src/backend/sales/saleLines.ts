// RF-VE-08: the lines of a sale with how much of each was already returned, read inside the transaction that
// returns or voids it; and the sale as the screen lists it once that transaction committed.
import type { Kysely } from "kysely";
import { ApiError } from "@modules/request-guard/server/apiError";
import { type OwnUnit, unitOfRow } from "@backend/app/unitOfRow";
import type { Database } from "@backend/db/schema";
import type { DaySale } from "@shared/sales/types";
import { daySales } from "@backend/app/daySales";

export interface SaleLineLeft {
  id: string;
  productId: string;
  soldMilli: number;
  // Sold minus returned: what can still come back.
  leftMilli: number;
  unitPriceE4: number;
  // The unit it was sold in (RF-VE-18).
  soldBy: OwnUnit;
}

export const saleLines = async (db: Kysely<Database>, saleId: string): Promise<SaleLineLeft[]> => {
  const rows = await db
    .selectFrom("sale_line as line")
    .leftJoin("sale_return_line as back", "back.sale_line_id", "line.id")
    .select(["line.id", "line.product_id", "line.quantity_milli", "line.unit_price_e4", "line.position"])
    .select(["line.unit", "line.unit_content_milli"])
    .select((eb) => eb.fn.sum<number | string | null>("back.quantity_milli").as("returned_milli"))
    .where("line.sale_id", "=", saleId)
    .groupBy(["line.id", "line.product_id", "line.quantity_milli", "line.unit_price_e4", "line.position"])
    .groupBy(["line.unit", "line.unit_content_milli"])
    .orderBy("line.position")
    .execute();
  return rows.map((row) => ({
    id: row.id,
    productId: row.product_id,
    soldMilli: row.quantity_milli,
    leftMilli: row.quantity_milli - Number(row.returned_milli ?? 0),
    unitPriceE4: row.unit_price_e4,
    soldBy: unitOfRow(row),
  }));
};

export const saleNotFound = (): ApiError => new ApiError(404, "sale_not_found", "The sale does not exist.");

// Called once the sale is known to exist.
export const listedSale = async (db: Kysely<Database>, saleId: string, day: string): Promise<DaySale> =>
  (await daySales(db, day)).find(({ id }) => id === saleId) as DaySale;
