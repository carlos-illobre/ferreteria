// CU-04
// The imports and the one open, for every piece of Historial de precios (read it with useHistory).
import { createContext } from "preact";
import type { History } from "./createHistory";
import type { HistoryActions } from "./historyActions";

export type HistoryStore = History & HistoryActions;

export const HistoryContext = createContext<HistoryStore | null>(null);
