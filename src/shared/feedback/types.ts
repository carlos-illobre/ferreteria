// A report of an error or an improvement (CU-17, RF-EM-01..03).
import type { InferOutput } from "valibot";
import type { reportKindSchema, reportStateSchema, saveStateSchema, sendReportSchema } from "./schemas";

export type ReportKind = InferOutput<typeof reportKindSchema>;
export type ReportState = InferOutput<typeof reportStateSchema>;
export type SendReport = InferOutput<typeof sendReportSchema>;
export type SaveState = InferOutput<typeof saveStateSchema>;

// A capture of a report: what it shows («Vender», «Imagen 1») and where its image is (/api/files/…). The
// mocks have no image (null) and draw a fake screen instead.
export interface ReportCapture {
  name: string;
  url: string | null;
}

export interface Report {
  id: string;
  kind: ReportKind;
  state: ReportState;
  message: string;
  // The screen it was sent from (its title) and its app path, when it has one.
  from: string;
  fromPath: string | null;
  who: string;
  when: string;
  // The screen's capture first, then the ones the user added.
  shots: ReportCapture[];
}
