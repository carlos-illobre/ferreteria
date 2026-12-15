import { devCase } from "@lib/dev/devCase";
import type { Anomaly } from "@shared/anomalies/types";
import { anomalies } from "./mocks/anomalies";

// Mock data until the backend exists. ?case=empty (development only) is the mockup's «Ninguna abierta».
export const listAnomalies = async (): Promise<Anomaly[]> =>
  devCase() === "empty" ? [] : anomalies.map((anomaly) => ({ ...anomaly }));
