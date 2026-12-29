// CU-16, ADR-0039: the four periods, so changing the period on screen asks nothing (the year on its own, for the server
// to attend to others in between: it is as heavy as the rest together), and what does not depend on the period: today's debts of customers and with suppliers, the open anomalies of the
// kinds the person sees (RF-AN-04: none, and the number is not sent) and the inventory's progress. Days are
// Argentina's (ADR-0023 §5).
import type { Kysely } from "kysely";
import { businessDay } from "@backend/app/businessDay";
import type { Database } from "@backend/db/schema";
import { visibleKinds } from "@modules/anomalies/shared/visibleKinds";
import type { AnomalyViewer } from "@modules/anomalies/shared/types";
import { anomalySetup } from "@backend/app/anomalies";
import type { BusinessToday, PeriodReport, ReportsNow } from "@shared/reports/types";
import { customersOweOf } from "./db/customersOweOf";
import { inventoryProgressOf } from "./inventoryProgressOf";
import { openAnomaliesOf } from "@backend/app/openAnomaliesOf";
import { owedToSuppliersOf } from "./db/owedToSuppliersOf";
import { periodReport } from "./periodReport";

type Db = Kysely<Database>;

interface Asked {
  now: Date;
  viewer: AnomalyViewer;
}

const openAnomalies = async (db: Db, viewer: AnomalyViewer): Promise<Pick<BusinessToday, "openAnomalies">> =>
  visibleKinds(anomalySetup.kinds, viewer).length ? { openAnomalies: await openAnomaliesOf(db, viewer) } : {};

const businessToday = async (db: Db, today: string, viewer: AnomalyViewer): Promise<BusinessToday> => {
  const [customersOwe, owedToSuppliers, anomalies, progress] = await Promise.all([
    customersOweOf(db),
    owedToSuppliersOf(db),
    openAnomalies(db, viewer),
    inventoryProgressOf(db, today),
  ]);
  return { customersOwe, owedToSuppliers, ...anomalies, ...progress };
};

export const reportsNow = async (db: Db, { now, viewer }: Asked): Promise<ReportsNow> => {
  const today = businessDay(now);
  const given = { today, now };
  const [day, week, month, business] = await Promise.all([
    periodReport(db, "day", given),
    periodReport(db, "week", given),
    periodReport(db, "month", given),
    businessToday(db, today, viewer),
  ]);
  return { periods: { day, week, month }, today: business };
};

export const reportsYear = (db: Db, now: Date): Promise<PeriodReport> =>
  periodReport(db, "year", { today: businessDay(now), now });
