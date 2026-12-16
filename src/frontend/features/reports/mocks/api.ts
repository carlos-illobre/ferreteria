// The mock backend (ADR-0046): api.ts re-exports it until its slice connects it, with these same exports.
import type { BusinessToday, PeriodReport, ReportPeriod } from "@shared/reports/types";
import { periodReports } from "./periodReports";

export interface ReportsData {
  periods: Record<ReportPeriod, PeriodReport>;
  today: BusinessToday;
}

const businessToday: BusinessToday = {
  customersOwe: 827279,
  owedToSuppliers: 3201750,
  openAnomalies: 4,
  countedShare: 62,
  countedProducts: 318,
  countedValue: 4865000,
};

export const getReportsData = async (): Promise<ReportsData> => ({
  periods: periodReports,
  today: businessToday,
});
