// The mock backend (ADR-0046): what api.ts exports, answered in memory for pnpm dev, the previews, the visual
// tests and the stores' tests. What is changed lasts until the list is asked for again.
import { mockDelay } from "@lib/dev/mockDelay";
import { replaceById } from "@shared/arrays/replaceById";
import type { Report, ReportComment, ReportState } from "@shared/feedback/types";
import type { ReportChange } from "../reportChange";
import type { ReportDraft } from "../reportDraft";
import { reports } from "./reports";

const me = "Usuario Uno";

let nextId = 1;
let current: Report[] = [];

export const listReports = async (): Promise<Report[]> => {
  current = reports.map((report) => ({ ...report }));
  return current;
};

const change = (report: Report | undefined, changed: Partial<Report>): Promise<Report> => {
  if (!report) return Promise.reject(new Error("The report does not exist."));
  current = replaceById(current, report.id, changed);
  return mockDelay(600, { ...report, ...changed });
};

const reportOf = (id: string): Report | undefined => current.find((report) => report.id === id);

// The spinner for a moment, as the backend takes; the captures are shown from the device.
export const sendReport: (sent: ReportDraft, key: string) => Promise<Report> = async ({
  shots,
  ...draft
}) => {
  const sent: Report = {
    ...draft,
    id: `sent-${nextId++}`,
    state: "open",
    who: "usuario1@ejemplo.com",
    when: "Recién",
    shots: shots.map(({ name, image }) => ({ name, url: URL.createObjectURL(image) })),
    ...{ version: 0, edit: null, comments: [], hasNews: false },
  };
  current = [sent, ...current];
  return mockDelay(600, sent);
};

// RF-EM-03: saving a state takes a moment.
export const saveState: (reportId: string, state: ReportState) => Promise<void> = async (id, state) => {
  current = replaceById(current, id, { state });
  return mockDelay(600);
};

export const seeReport = (reportId: string): Promise<Report> =>
  change(reportOf(reportId), { hasNews: false });

export const editReport: (edit: ReportChange, key: string) => Promise<Report> = async (edit) => {
  const { reportId, version, kind, message, kept, added } = edit;
  const before = reportOf(reportId);
  const original = before && (before.edit?.original ?? { kind: before.kind, message: before.message });
  const shots = [...kept, ...added.map(({ name, image }) => ({ name, url: URL.createObjectURL(image) }))];
  return change(before, {
    ...{ kind, message, shots, version: version + 1 },
    edit: { who: me, when: "Recién", original: original ?? null },
  });
};

export const addComment: (reportId: string, text: string, key: string) => Promise<Report> = (id, text) => {
  const report = reportOf(id);
  const comment: ReportComment = {
    ...{ id: `comment-${nextId++}`, who: me, when: "Recién", text },
    ...{ isMine: true, isEdited: false },
  };
  return change(report, { comments: [...(report?.comments ?? []), comment] });
};

const withComment = (commentId: string): Report | undefined =>
  current.find(({ comments }) => comments.some(({ id }) => id === commentId));

export const editComment: (commentId: string, text: string, key: string) => Promise<Report> = (id, text) => {
  const report = withComment(id);
  return change(report, { comments: replaceById(report?.comments ?? [], id, { text, isEdited: true }) });
};

export const deleteComment: (commentId: string, key: string) => Promise<Report> = (id) => {
  const report = withComment(id);
  return change(report, { comments: (report?.comments ?? []).filter((comment) => comment.id !== id) });
};
