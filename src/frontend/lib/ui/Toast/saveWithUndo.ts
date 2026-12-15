import { showToast } from "./showToast";
import type { ToastItem } from "./toastList";

export interface SaveWithUndo<T> extends Omit<ToastItem, "id" | "onUndo"> {
  // Stores a value: called with `after` now and with `before` on «Deshacer».
  save: (value: T) => void;
  before: T;
  after: T;
}

// Saves a value and offers «Deshacer», which saves the value before it (RNF-08). Replaces the hand-made
// snapshot + showToast({ onUndo: () => save(before) }) of domain PhotoFlow, ScanToFind, ScanToAssociate
// and StockPlaceDialog and of the features' actions (orders statusActions, boardMoves, orderActions,
// invoicesActions, feedbackActions…). Returns what hides the toast.
export const saveWithUndo = <T>({ save, before, after, ...toast }: SaveWithUndo<T>): (() => void) => {
  save(after);
  return showToast({ ...toast, onUndo: () => save(before) });
};
