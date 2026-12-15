import { useStore } from "@lib/store/useStore";
import { AnomaliesContext, type AnomaliesStore } from "./AnomaliesContext";

export const useAnomalies = (): AnomaliesStore => useStore(AnomaliesContext);
