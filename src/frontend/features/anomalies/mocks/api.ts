// The mock backend (ADR-0046): api.ts re-exports it until its slice connects it, with these same exports.
import { mockDelay } from "@lib/dev/mockDelay";
import type { Anomaly } from "@shared/anomalies/types";
import { anomalies } from "./anomalies";

// Mock data until the backend exists.
export const listAnomalies = async (): Promise<Anomaly[]> => anomalies.map((anomaly) => ({ ...anomaly }));

// RF-AN-02: the suggested way is done by the backend (simulated: it takes a moment); it answers
// with the anomaly.
export const applyFix = async (anomaly: Anomaly): Promise<Anomaly> => mockDelay(700, anomaly);
