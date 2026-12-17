// GET /api/reports/reports (CU-16, ADR-0039): the four periods at once, so changing the period on screen asks nothing,
// and what does not depend on the period: today's debts of customers and with suppliers, the open anomalies and the
// inventory's progress. Days are Argentina's (ADR-0023 §5).
import type { Kysely } from "kysely";
import { businessDay } from "@backend/app/businessDay";
import type { Database } from "@backend/db/schema";
import type { BusinessToday, ReportsData } from "@shared/reports/types";
import { customersOweOf } from "./db/customersOweOf";
import { inventoryProgressOf } from "./inventoryProgressOf";
import { openAnomaliesOf } from "@backend/app/openAnomaliesOf";
import { owedToSuppliersOf } from "./db/owedToSuppliersOf";
import { periodReport } from "./periodReport";

type Db = Kysely<Database>;

const businessToday = async (db: Db, today: string): Promise<BusinessToday> => {
  const [customersOwe, owedToSuppliers, openAnomalies, progress] = await Promise.all([
    customersOweOf(db),
    owedToSuppliersOf(db),
    openAnomaliesOf(db),
    inventoryProgressOf(db, today),
  ]);
  return { customersOwe, owedToSuppliers, openAnomalies, ...progress };
};

export const reportsScreen = async (db: Db, now: Date): Promise<ReportsData> => {
  const today = businessDay(now);
  const given = { today, now };
  const [day, week, month, year, business] = await Promise.all([
    periodReport(db, "day", given),
    periodReport(db, "week", given),
    periodReport(db, "month", given),
    periodReport(db, "year", given),
    businessToday(db, today),
  ]);
  return { periods: { day, week, month, year }, today: business };
};
