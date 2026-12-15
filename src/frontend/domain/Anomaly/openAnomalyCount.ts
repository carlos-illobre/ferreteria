import { signal } from "@preact/signals";

// How many anomalies are open: the menu's badge on Anomalías; the Anomalías screen keeps it current.
export const openAnomalyCount = signal(4);
