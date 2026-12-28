// CU-04 RF-LP-07 P-12b: what the user does in Historial de precios. Another import's changes are asked for when it
// is chosen; if they cannot be loaded, a notice offers «Reintentar» (RF-GE-01).
import { batch } from "@preact/signals";
// The toasts from their own modules: ui-kit/client/ui/index loads every component, which needs a page (the tests run in Node).
import { showFailure } from "@modules/ui-kit/client/ui/Toast/showFailure";
import type { PriceChangeKind } from "@shared/lists/priceChangeKind";
import { listChanges } from "./api";
import type { History } from "./createHistory";

export interface HistoryActions {
  pickSupplier: (supplier: string | null) => void;
  pickImport: (id: string) => void;
  pickKind: (kind: PriceChangeKind) => void;
}

// Resolves whether the changes of the import are there.
const isLoaded = async (history: History, id: string): Promise<boolean> => {
  if (history.changes.value[id]) return true;
  const changes = await listChanges(id).catch(() => null);
  if (changes) history.changes.value = { ...history.changes.value, [id]: changes };
  return changes !== null;
};

const load = async (history: History): Promise<void> => {
  const id = history.openId.value;
  if (id === null || (await isLoaded(history, id))) return;
  showFailure({
    text: "No se pudieron cargar los cambios",
    isLoad: true,
    retriedText: "Se cargaron los cambios",
    isClosable: true,
    onRetry: () => isLoaded(history, id),
  });
};

// Another import or filter: its rows and counts come in again (keyed in ChangesTable, DetailCounts).
const change = (history: History, update: () => void): void => {
  batch(update);
  void load(history);
};

export const historyActions = (history: History): HistoryActions => ({
  // The open import stays if it is of that supplier; if not, its newest one opens.
  pickSupplier: (supplier) =>
    change(history, () => {
      history.supplier.value = supplier;
      if (!history.shown.value.some(({ id }) => id === history.openId.value))
        history.openId.value = history.shown.value[0]?.id ?? null;
      history.query.value = "";
    }),
  pickImport: (id) =>
    change(history, () => {
      history.openId.value = id;
      history.query.value = "";
    }),
  pickKind: (kind) => batch(() => (history.kind.value = kind)),
});
