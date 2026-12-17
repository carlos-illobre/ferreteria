// CU-04: the screen's store, read by any of its pieces.
import { useStore } from "@lib/store/useStore";
import { HistoryContext, type HistoryStore } from "./HistoryContext";

export const useHistory = (): HistoryStore => useStore(HistoryContext);
