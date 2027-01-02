// Tables of Sugerencias (CU-17, RF-EM-01..08): the reports, their captures and comments, kept while the report exists;
// how each was edited; and up to where each person saw it.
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
  // turn: its place among every comment and edit of every report (counter «feedback»).
  feedback_comment: {
    id: string;
    report_id: string;
    user_id: string;
    text: string;
    created_at: string;
    edited_at: string | null;
    turn: number;
  };
  // One row for each report edited at least once (RF-EM-06).
  feedback_edit: {
    report_id: string;
    // How many times.
    version: number;
    // As it was sent.
    original_kind: ReportKind;
    original_message: string;
    // The last one.
    user_id: string;
    edited_at: string;
    turn: number;
  };
  // RF-EM-08: the last turn of a report its person had on screen; no row, none.
  feedback_seen: { report_id: string; user_id: string; turn: number };
}
