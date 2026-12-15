import { saveWithUndo } from "@lib/ui/index";
import { replaceById } from "@shared/arrays/replaceById";
import type { Report, ReportState } from "@shared/feedback/types";
import { saveDone } from "./api";
import type { Feedback, ReportKindFilter } from "./createFeedback";

export interface FeedbackActions {
  pickState: (state: ReportState) => void;
  pickKind: (kind: ReportKindFilter) => void;
  // RF-EM-03: discarded or back to pending; «Deshacer» puts it back.
  setState: (report: Report, state: ReportState) => void;
  // RF-EM-03: done, once the backend has it (it takes a moment).
  markDone: (report: Report) => Promise<void>;
}

const sayState: Record<ReportState, string> = {
  done: "Marcado como hecho",
  gone: "Descartado",
  open: "Volvió a pendiente",
};

const putState = (store: Feedback, id: string, state: ReportState): void => {
  store.items.value = replaceById(store.items.value, id, { state });
};

const setState = (store: Feedback, report: Report, state: ReportState): void => {
  saveWithUndo({
    save: (each: ReportState) => putState(store, report.id, each),
    before: report.state,
    after: state,
    text: sayState[state],
    isOk: state !== "gone",
  });
};

export const feedbackActions = (store: Feedback): FeedbackActions => ({
  pickState: (state) => (store.state.value = state),
  pickKind: (kind) => (store.kind.value = kind),
  setState: (report, state) => setState(store, report, state),
  markDone: async (report) => {
    await saveDone(report);
    setState(store, report, "done");
  },
});
