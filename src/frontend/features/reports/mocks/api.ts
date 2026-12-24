// The mock backend (ADR-0046): what api.ts exports, in memory, for mocks mode (pnpm dev, previews, visual and store
// tests).
import { canDo } from "@domain/Access/canDo";
import { anomalySeers } from "@shared/anomalies/anomalyCatalog";
import type { BusinessToday, ReportsData } from "@shared/reports/types";
import { periodReports } from "./periodReports";

export type { ReportsData };

const businessToday: BusinessToday = {
  customersOwe: 827279,
  owedToSuppliers: 3201750,
  countedShare: 62,
  countedProducts: 318,
  countedValue: 4865000,
};

export const getReportsData = async (): Promise<ReportsData> => ({
  periods: periodReports,
  // RF-AN-04: the number is not sent to whoever sees no kind.
  today: canDo(...anomalySeers) ? { ...businessToday, openAnomalies: 4 } : businessToday,
});
