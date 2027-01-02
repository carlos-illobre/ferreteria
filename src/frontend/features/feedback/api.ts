// CU-17 RF-EM-01..08: Sugerencias against the backend (ADR-0028); mocks/api.ts has the same exports.
import { http } from "@lib/http/http";
import type { Report, ReportState } from "@shared/feedback/types";
import type { ReportChange } from "./reportChange";
import type { ReportDraft } from "./reportDraft";

// RF-EM-07: every report, or only the person's own without «Sugerencias».
export const listReports = (): Promise<Report[]> => http.get("/api/feedback/feedback");

// Each capture is uploaded first (ADR-0038 §2), then the report names them.
const uploaded = (shots: ReportDraft["shots"]): Promise<{ name: string; file: string }[]> =>
  Promise.all(
    shots.map(async ({ name, image }) => {
      const { file } = await http.upload<{ file: string }>("/api/feedback/shot", image);
      return { name, file };
    }),
  );

// RF-EM-01: it answers the report as the list shows it.
export const sendReport = async ({ shots, ...draft }: ReportDraft, key: string): Promise<Report> =>
  http.post("/api/feedback/send", { ...draft, shots: await uploaded(shots) }, key);

// RF-EM-03: Done, Discarded or back to Pending.
export const saveState = async (reportId: string, state: ReportState): Promise<void> => {
  await http.post("/api/feedback/state", { reportId, state });
};

// RF-EM-08: the report as it is now, which the person has on screen. Like every one below, it answers the whole report.
export const seeReport = (reportId: string): Promise<Report> => http.post("/api/feedback/seen", { reportId });

// RF-EM-06: a capture that stays is named by the file it is served from.
export const editReport = async ({ kept, added, ...said }: ReportChange, key: string): Promise<Report> => {
  const stay = kept.map(({ name, url }) => ({ name, file: url?.split("/").at(-1) }));
  return http.post("/api/feedback/edit", { ...said, shots: [...stay, ...(await uploaded(added))] }, key);
};

// RF-EM-05.
export const addComment = (reportId: string, text: string, key: string): Promise<Report> =>
  http.post("/api/feedback/comment", { reportId, text }, key);

export const editComment = (commentId: string, text: string, key: string): Promise<Report> =>
  http.post("/api/feedback/editComment", { commentId, text }, key);

export const deleteComment = (commentId: string, key: string): Promise<Report> =>
  http.post("/api/feedback/deleteComment", { commentId }, key);
