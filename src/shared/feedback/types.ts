// A report of an error or an improvement (CU-17, RF-EM-01..08).
import type { InferOutput } from "valibot";
import type {
  addCommentSchema,
  editCommentSchema,
  editReportSchema,
  reportKindSchema,
  reportStateSchema,
  saveStateSchema,
  sendReportSchema,
} from "./schemas";

export type ReportKind = InferOutput<typeof reportKindSchema>;
export type ReportState = InferOutput<typeof reportStateSchema>;
export type SendReport = InferOutput<typeof sendReportSchema>;
export type SaveState = InferOutput<typeof saveStateSchema>;
export type EditReport = InferOutput<typeof editReportSchema>;
export type AddComment = InferOutput<typeof addCommentSchema>;
export type EditComment = InferOutput<typeof editCommentSchema>;

// A capture of a report: what it shows («Vender», «Imagen 1») and where its image is (/api/files/…). The
// mocks have no image (null) and draw a fake screen instead.
export interface ReportCapture {
  name: string;
  url: string | null;
}

// RF-EM-05. who: the name of their account (RF-US-28), never the email.
export interface ReportComment {
  id: string;
  who: string;
  when: string;
  text: string;
  isMine: boolean;
  isEdited: boolean;
}

// RF-EM-06: its last edit. original: how it was sent, when what it says now differs.
export interface ReportEdit {
  who: string;
  when: string;
  original: { kind: ReportKind; message: string } | null;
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
  // How many times it was edited.
  version: number;
  edit: ReportEdit | null;
  // Oldest first.
  comments: ReportComment[];
  // RF-EM-08: somebody else commented or edited it since this person last opened it.
  hasNews: boolean;
}
