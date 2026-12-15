import { createContext } from "preact";
import type { AnomaliesActions } from "./anomaliesActions";
import type { Anomalies } from "./createAnomalies";

export type AnomaliesStore = Anomalies & AnomaliesActions;

// The anomalies and their filters, for every piece of Anomalías (read it with useAnomalies).
export const AnomaliesContext = createContext<AnomaliesStore | null>(null);
