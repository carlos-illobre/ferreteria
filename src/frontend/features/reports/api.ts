// CU-16 RF-RE-01 RF-RE-02 RF-RE-05: Reportes against the backend (ADR-0028, ADR-0039); mocks/api.ts has the same
// exports.
import { http } from "@lib/http/http";
import type { ReportsData } from "@shared/reports/types";

export type { ReportsData };

export const getReportsData = (): Promise<ReportsData> => http.get("/api/reports/reports");
