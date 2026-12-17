// Tests only (ADR-0046): the anomalies as Anomalías shows them (GET /api/anomalies/anomalies, CU-03), so a use case's
// test reads back what it opened the way the screen reads it (RF-AN-01).
import type { AnomaliesData, Anomaly } from "@shared/anomalies/types";
import type { TestApp } from "./testApp";

export const shownAnomalies = async (app: Pick<TestApp, "request">): Promise<Anomaly[]> =>
  ((await (await app.request("/api/anomalies/anomalies")).json()) as AnomaliesData).anomalies;
