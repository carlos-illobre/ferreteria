// CU-16 RF-RE-01 RF-RE-02 RF-RE-05: Reportes against the backend (ADR-0028, ADR-0039); mocks/api.ts has the same
// exports.
import { http } from "@lib/http/http";
import type { PeriodReport, ReportsData, ReportsNow } from "@shared/reports/types";

export type { ReportsData };

// The year apart, so the server attends to the others in between; both before showing anything.
export const getReportsData = async (): Promise<ReportsData> => {
  const [{ periods, today }, year] = await Promise.all([
    http.get<ReportsNow>("/api/reports/now"),
    http.get<PeriodReport>("/api/reports/year"),
  ]);
  return { periods: { ...periods, year }, today };
};
