// The indicators derived from the business tables (ADR-0024 §1, RNF-20), as kpi_* views the future screen
// reads: sales.perDay, sales.linesPerSale, activity.byHour (sales), products.total, suppliers.withList,
// photos.perDay, ai.spendMonth and ai.correctedShare. Months add up their days.
import type { Kysely } from "kysely";

// Only the columns the views read, as they were when this migration was written.
interface ViewSources {
  sale: { id: string; day: string; created_at: string };
  sale_line: { id: string; sale_id: string };
  product: { id: string };
  supplier_sheet: { supplier_id: string | null; state: string };
  ai_reading: { id: string; day: string; cost_usd_e6: number; is_corrected: number };
}

type Db = Kysely<ViewSources>;

const salesDay = (db: Db) =>
  db
    .selectFrom("sale")
    .leftJoin("sale_line", "sale_line.sale_id", "sale.id")
    .select((eb) => [
      "sale.day",
      eb.fn.count<number>("sale.id").distinct().as("sales"),
      eb.fn.count<number>("sale_line.id").as("lines"),
    ])
    .groupBy("sale.day");

// The hour in UTC, «2026-12-16T15», as in metric_hour.
const salesHour = (db: Db) =>
  db
    .selectFrom("sale")
    .select((eb) => [
      eb.fn<string>("substr", ["created_at", eb.val(1), eb.val(13)]).as("hour"),
      eb.fn.countAll<number>().as("sales"),
    ])
    .groupBy("hour");

const catalog = (db: Db) =>
  db.selectNoFrom((eb) => [
    eb.selectFrom("product").select(eb.fn.countAll<number>().as("n")).as("products"),
    eb
      .selectFrom("supplier_sheet")
      .where("state", "=", "current")
      .select((sheet) => sheet.fn.count<number>("supplier_id").distinct().as("n"))
      .as("suppliers_with_list"),
  ]);

const aiDay = (db: Db) =>
  db
    .selectFrom("ai_reading")
    .select((eb) => [
      "day",
      eb.fn.countAll<number>().as("readings"),
      eb.fn.sum<number>("cost_usd_e6").as("cost_usd_e6"),
      eb.fn.sum<number>("is_corrected").as("corrected"),
    ])
    .groupBy("day");

export const up = async (unknownDb: Kysely<unknown>): Promise<void> => {
  const db = unknownDb as Db;
  await db.schema.createView("kpi_sales_day").as(salesDay(db)).execute();
  await db.schema.createView("kpi_sales_hour").as(salesHour(db)).execute();
  await db.schema.createView("kpi_catalog").as(catalog(db)).execute();
  await db.schema.createView("kpi_ai_day").as(aiDay(db)).execute();
};
