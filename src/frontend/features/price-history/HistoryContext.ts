import { createContext } from "preact";
import type { History } from "./createHistory";
import type { HistoryActions } from "./historyActions";

export type HistoryStore = History & HistoryActions;

// The imports and the one open, for every piece of Historial de precios (read it with useHistory).
export const HistoryContext = createContext<HistoryStore | null>(null);
