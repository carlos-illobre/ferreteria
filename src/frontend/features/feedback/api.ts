// CU-17 RF-EM-01..03: Sugerencias against the backend (ADR-0028); mocks/api.ts has the same exports.
import { http } from "@lib/http/http";
import type { Report, ReportState } from "@shared/feedback/types";
import type { ReportDraft } from "./reportDraft";

export const listReports = (): Promise<Report[]> => http.get("/api/feedback/feedback");

// RF-EM-01: each capture is uploaded first (ADR-0038 §2), then the report names them; it answers the report
// as the list shows it.
export const sendReport = async ({ shots, ...draft }: ReportDraft, key: string): Promise<Report> => {
  const files = await Promise.all(
    shots.map(async ({ name, image }) => {
      const { file } = await http.upload<{ file: string }>("/api/feedback/shot", image);
      return { name, file };
    }),
  );
  return http.post("/api/feedback/send", { ...draft, shots: files }, key);
};

// RF-EM-03: Done, Discarded or back to Pending.
export const saveState = async (reportId: string, state: ReportState): Promise<void> => {
  await http.post("/api/feedback/state", { reportId, state });
};
