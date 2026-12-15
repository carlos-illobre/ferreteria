import { createContext } from "preact";
import type { AnomalyActions } from "./anomalyActions";
import type { Anomalies } from "./createAnomalies";

export type AnomaliesStore = Anomalies & AnomalyActions;

// The anomalies and their filters, for every piece of Anomalías (read it with useAnomalies).
export const AnomaliesContext = createContext<AnomaliesStore | null>(null);
