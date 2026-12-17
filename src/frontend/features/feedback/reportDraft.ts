// CU-17 RF-EM-01 RF-EM-02: a report about to be sent from the frame, with its captures.
import type { ReportKind } from "@shared/feedback/types";

// RF-EM-01, RF-EM-02: a report about to be sent from the frame's dialog, with its captures as images on the
// device (already WebP, ADR-0038 §2).
export interface ReportDraft {
  kind: ReportKind;
  message: string;
  from: string;
  fromPath: string | null;
  shots: { name: string; image: Blob }[];
}
