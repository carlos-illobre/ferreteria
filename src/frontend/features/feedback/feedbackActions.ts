import { showToast } from "@lib/ui/index";
import type { Report, ReportState } from "@shared/feedback/types";
import { refilter, type Feedback, type KindFilter } from "./createFeedback";

export interface FeedbackActions {
  pickState: (state: ReportState) => void;
  pickKind: (kind: KindFilter) => void;
  // RF-EM-03: done, discarded or back to pending; «Deshacer» puts it back.
  setState: (report: Report, state: ReportState) => void;
}

const sayState: Record<ReportState, string> = {
  done: "Marcado como hecho",
  gone: "Descartado",
  open: "Volvió a pendiente",
};

const patch = (store: Feedback, id: string, state: ReportState): void =>
  refilter(() => {
    store.items.value = store.items.value.map((report) => (report.id === id ? { ...report, state } : report));
  });

export const feedbackActions = (store: Feedback): FeedbackActions => ({
  pickState: (state) => refilter(() => (store.state.value = state)),
  pickKind: (kind) => refilter(() => (store.kind.value = kind)),
  setState: (report, state) => {
    patch(store, report.id, state);
    showToast({
      text: sayState[state],
      isOk: state !== "gone",
      onUndo: () => patch(store, report.id, report.state),
    });
  },
});
