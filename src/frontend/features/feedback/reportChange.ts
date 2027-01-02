// CU-17 RF-EM-06: a report as its edit leaves it: what it says, the captures it had that stay, and the new ones, as images on
// the device (already WebP). version: the one it was read with.
import type { ReportCapture, ReportKind } from "@shared/feedback/types";
import type { ReportDraft } from "./reportDraft";

export interface ReportChange {
  reportId: string;
  version: number;
  kind: ReportKind;
  message: string;
  kept: ReportCapture[];
  added: ReportDraft["shots"];
}
