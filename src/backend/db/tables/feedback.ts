// Tables of Sugerencias (CU-17, RF-EM-01..03): the reports and their captures, kept while the report exists.
import type { ReportKind, ReportState } from "@shared/feedback/types";

export interface FeedbackTables {
  feedback_report: {
    id: string;
    kind: ReportKind;
    state: ReportState;
    message: string;
    // The screen it was sent from: its title and its app path, when it has one.
    from_title: string;
    from_path: string | null;
    user_id: string;
    created_at: string;
  };
  feedback_shot: {
    report_id: string;
    position: number;
    // What it shows: the screen it was sent from or «Imagen 1» (CU-17).
    name: string;
    // The stored WebP (ADR-0026 §6): its name is `${file_hash}.webp`.
    file_hash: string;
  };
}
