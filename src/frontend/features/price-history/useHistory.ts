import { useStore } from "@lib/store/useStore";
import { HistoryContext, type HistoryStore } from "./HistoryContext";

export const useHistory = (): HistoryStore => useStore(HistoryContext);
