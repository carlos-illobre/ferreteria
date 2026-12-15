import { batch } from "@preact/signals";
import { viewTransition } from "@lib/motion/viewTransition";
import type { PriceChangeKind } from "@shared/lists/priceChangeKind";
import type { History } from "./createHistory";

export interface HistoryActions {
  pickSupplier: (supplier: string | null) => void;
  pickImport: (id: string) => void;
  pickKind: (kind: PriceChangeKind) => void;
}

// Another import or filter: the detail changes in a View Transition (T5: added to the mockup's motion).
const change = (update: () => void): void => viewTransition(() => batch(update), { types: ["history"] });

export const historyActions = (history: History): HistoryActions => ({
  // The open import stays if it is of that supplier; if not, its newest one opens.
  pickSupplier: (supplier) =>
    change(() => {
      history.supplier.value = supplier;
      if (!history.shown.value.some(({ id }) => id === history.openId.value))
        history.openId.value = history.shown.value[0]?.id ?? null;
      history.query.value = "";
    }),
  pickImport: (id) =>
    change(() => {
      history.openId.value = id;
      history.query.value = "";
    }),
  pickKind: (kind) => change(() => (history.kind.value = kind)),
});
