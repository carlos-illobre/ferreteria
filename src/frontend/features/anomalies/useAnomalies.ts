import { useContext } from "preact/hooks";
import { AnomaliesContext, type AnomaliesStore } from "./AnomaliesContext";

export const useAnomalies = (): AnomaliesStore => useContext(AnomaliesContext) as AnomaliesStore;
