import { devCase } from "@lib/dev/devCase";
import type { BusinessToday, PeriodReport, ReportPeriod } from "@shared/reports/types";
import { periodReports } from "./mocks/periodReports";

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

const NO_DATA = "Sin datos";

// A period without sales yet: the same stretches, all in zero.
const emptied = (report: PeriodReport): PeriodReport => ({
  ...report,
  stretches: report.stretches.map(({ label }) => ({ label, amount: 0 })),
  ...{ sales: 0, salesCount: 0, profit: 0, fixedCosts: 0, invoiceA: 0, invoiceB: 0 },
  ...{ purchases: 0, paidToSuppliers: 0, collectedFromCustomers: 0, topSold: [] },
  changes: { sales: NO_DATA, profit: NO_DATA, fixedCosts: NO_DATA, result: NO_DATA },
  payments: report.payments.map((share) => ({ ...share, amount: 0, count: 0 })),
});

// ?case=empty (development only) is the mockup's «Sin ventas todavía».
export const getReportsData = async (): Promise<ReportsData> => {
  const periods =
    devCase() === "empty"
      ? {
          day: emptied(periodReports.day),
          week: emptied(periodReports.week),
          month: emptied(periodReports.month),
          year: emptied(periodReports.year),
        }
      : periodReports;
  return { periods, today: businessToday };
};
