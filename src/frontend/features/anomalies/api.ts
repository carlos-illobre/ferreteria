import { devCase } from "@lib/dev/devCase";
import { mockDelay } from "@lib/dev/mockDelay";
import type { Anomaly } from "@shared/anomalies/types";
import { anomalies } from "./mocks/anomalies";

// Mock data until the backend exists. ?case=empty (development only) is the mockup's «Ninguna abierta».
export const listAnomalies = async (): Promise<Anomaly[]> =>
  devCase() === "empty" ? [] : anomalies.map((anomaly) => ({ ...anomaly }));

// RF-AN-02: the suggested way is done by the backend (simulated: it takes a moment, anomalies.html
// Mock.busy); it answers with the anomaly.
export const applyFix = async (anomaly: Anomaly): Promise<Anomaly> => mockDelay(700, anomaly);
