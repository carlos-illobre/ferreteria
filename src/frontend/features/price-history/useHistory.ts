import { useContext } from "preact/hooks";
import { HistoryContext, type HistoryStore } from "./HistoryContext";

export const useHistory = (): HistoryStore => useContext(HistoryContext) as HistoryStore;
