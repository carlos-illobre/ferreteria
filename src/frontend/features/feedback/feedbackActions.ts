// The toasts from their own modules: lib/ui/index loads every component, which needs a page (the tests run in Node).
import { saveWithUndo } from "@lib/ui/Toast/saveWithUndo";
import { showFailure } from "@lib/ui/Toast/showFailure";
import { showToast } from "@lib/ui/Toast/showToast";
import { replaceById } from "@shared/arrays/replaceById";
import type { Report, ReportState } from "@shared/feedback/types";
import { saveState } from "./api";
import type { Feedback, ReportKindFilter } from "./createFeedback";

export interface FeedbackActions {
  pickState: (state: ReportState) => void;
  pickKind: (kind: ReportKindFilter) => void;
  // RF-EM-03: discarded or back to pending, at once; «Deshacer» puts it back.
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

const isSaved = (id: string, state: ReportState): Promise<boolean> =>
  saveState(id, state).then(
    () => true,
    () => false,
  );

// RF-GE-02, RF-GE-05: the list keeps the change; the notice stays until «Reintentar» saves it.
const saveOrRetry = async (id: string, state: ReportState): Promise<void> => {
  if (await isSaved(id, state)) return;
  showFailure({
    text: "No se pudo guardar el estado del reporte",
    retriedText: "Se guardó el estado del reporte",
    onRetry: () => isSaved(id, state),
  });
};

// Shown at once and saved; the notice of saveOrRetry covers a failure.
const keepState = (store: Feedback, id: string, state: ReportState): void => {
  putState(store, id, state);
  void saveOrRetry(id, state);
};

const setState = (store: Feedback, report: Report, state: ReportState): void => {
  saveWithUndo({
    save: (each: ReportState) => keepState(store, report.id, each),
    before: report.state,
    after: state,
    text: sayState[state],
    isOk: state !== "gone",
  });
};

// The wait is on «Marcar hecho»; if it could not be saved, the report stays pending and the notice says so.
const markDone = async (store: Feedback, report: Report): Promise<void> => {
  const done = (): true => {
    putState(store, report.id, "done");
    return true;
  };
  if (await isSaved(report.id, "done")) {
    done();
    showToast({ text: sayState.done, isOk: true, onUndo: () => keepState(store, report.id, report.state) });
    return;
  }
  showFailure({
    text: "No se pudo marcar el reporte como hecho",
    retriedText: "Se marcó el reporte como hecho",
    isClosable: true,
    onRetry: async () => (await isSaved(report.id, "done")) && done(),
  });
};

export const feedbackActions = (store: Feedback): FeedbackActions => ({
  pickState: (state) => (store.state.value = state),
  pickKind: (kind) => (store.kind.value = kind),
  setState: (report, state) => setState(store, report, state),
  markDone: (report) => markDone(store, report),
});
