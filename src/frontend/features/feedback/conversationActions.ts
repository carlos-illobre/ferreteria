// CU-17 RF-EM-05 RF-EM-06 RF-EM-08: the comments under a report and its edits, each saved before it shows.
import type { Report, ReportComment } from "@shared/feedback/types";
import { addComment, deleteComment, editComment, editReport, seeReport } from "./api";
import type { Feedback } from "./createFeedback";
import type { ReportChange } from "./reportChange";
import { putReport, sendOnce } from "./sendOnce";

export interface ConversationActions {
  // RF-EM-08: a report with something new is on screen: it comes as it is now, and is no longer new.
  see: (report: Report) => Promise<void>;
  write: (reportId: string, text: string) => void;
  // Whether something written is not sent: leaving asks (RF-GE-13).
  hasDraft: () => boolean;
  // Each answers whether it was saved.
  comment: (report: Report, written: string) => Promise<boolean>;
  correct: (comment: ReportComment, text: string) => Promise<boolean>;
  remove: (comment: ReportComment) => Promise<boolean>;
  edit: (change: ReportChange) => Promise<boolean>;
}

const write = ({ drafts }: Feedback, reportId: string, text: string): void => {
  drafts.value = { ...drafts.value, [reportId]: text };
};

// Without an answer it stays new, until it is opened again.
const see = async (store: Feedback, { id }: Report): Promise<void> => {
  const report = await seeReport(id).catch(() => null);
  if (report) putReport(store, report);
};

const comment = (store: Feedback, { id }: Report, written: string): Promise<boolean> => {
  const text = written.trim();
  return sendOnce(store, {
    what: `comment ${id}`,
    content: text,
    send: (key) => addComment(id, text, key),
    // What was written meanwhile stays.
    onSaved: () => store.drafts.value[id] === written && write(store, id, ""),
    text: "No se pudo guardar el comentario",
    retriedText: "Se guardó el comentario",
  });
};

const correct = (store: Feedback, { id }: ReportComment, text: string): Promise<boolean> =>
  sendOnce(store, {
    what: `correct ${id}`,
    content: text,
    send: (key) => editComment(id, text, key),
    onSaved: () => store.correcting.value?.id === id && (store.correcting.value = null),
    text: "No se pudo guardar el comentario",
    retriedText: "Se guardó el comentario",
  });

const remove = (store: Feedback, { id }: ReportComment): Promise<boolean> =>
  sendOnce(store, {
    what: `remove ${id}`,
    content: "",
    send: (key) => deleteComment(id, key),
    onSaved: () => undefined,
    text: "No se pudo borrar el comentario",
    retriedText: "Se borró el comentario",
  });

// RF-EM-06: somebody else edited it first: the window gets what it says now, and what was written there stays.
const comeLate = async (store: Feedback, reportId: string): Promise<boolean> => {
  const report = await seeReport(reportId).catch(() => null);
  if (report) putReport(store, report);
  return report !== null;
};

const edit = (store: Feedback, change: ReportChange): Promise<boolean> => {
  const { added, ...said } = change;
  return sendOnce(store, {
    what: `edit ${change.reportId}`,
    content: JSON.stringify([said, added.map(({ name, image }) => [name, image.size])]),
    send: (key) => editReport(change, key),
    onSaved: () => store.editing.value === change.reportId && (store.editing.value = null),
    text: "No se pudo guardar el reporte",
    retriedText: "Se guardó el reporte",
    onRefused: async (code) => code === "report_changed" && comeLate(store, change.reportId),
  });
};

export const conversationActions = (store: Feedback): ConversationActions => ({
  see: (report) => see(store, report),
  write: (reportId, text) => write(store, reportId, text),
  hasDraft: () => Object.values(store.drafts.value).some((written) => written.trim() !== ""),
  comment: (report, written) => comment(store, report, written),
  correct: (one, text) => correct(store, one, text),
  remove: (one) => remove(store, one),
  edit: (change) => edit(store, change),
});
