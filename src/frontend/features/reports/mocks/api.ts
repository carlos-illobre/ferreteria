// The mock backend (ADR-0046): what api.ts exports, in memory, for mocks mode (pnpm dev, previews, visual and store
// tests).
import type { BusinessToday, ReportsData } from "@shared/reports/types";
import { periodReports } from "./periodReports";

export type { ReportsData };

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
