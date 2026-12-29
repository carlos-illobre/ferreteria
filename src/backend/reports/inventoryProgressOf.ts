// CU-16, RF-RE-02 «avance del inventario», as Inventario measures it (RF-IN-10, RF-IN-03, countProgress): of the
// sales of the last days (parameter), the share whose product is counted; how many products are counted and their
// stock at the base of the price.
import type { Kysely } from "kysely";
import { countedProducts } from "@backend/app/countedProducts";
import { countProgress } from "@backend/app/countProgress";
import { countSales } from "@backend/app/countSales";
import { readParams } from "@backend/app/readParams";
import type { Database } from "@backend/db/schema";
import { addDays } from "@modules/es-ar/shared/addDays";
import type { BusinessToday } from "@shared/reports/types";

type Progress = Pick<BusinessToday, "countedShare" | "countedProducts" | "countedValue">;

export const inventoryProgressOf = async (db: Kysely<Database>, today: string): Promise<Progress> => {
  const days = (await readParams(db)).days / 10_000;
  const [sales, products] = await Promise.all([
    countSales(db, addDays(today, 1 - days)),
    countedProducts(db),
  ]);
  const { percent, counted, value } = countProgress(days, products, sales);
  return { countedShare: percent, countedProducts: counted, countedValue: value };
};
