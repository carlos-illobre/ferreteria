// Tests only (ADR-0046): the anomalies as Anomalías shows them (GET /api/anomalies/anomalies, CU-03), so a use case's
// test reads back what it opened the way the screen reads it (RF-AN-01): a compared amount as its text («−$ 5.000»).
import type { AnomaliesData, Anomaly, ComparedValue } from "@shared/anomalies/types";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import type { TestApp } from "./testApp";

const shown = ([label, value]: ComparedValue): ComparedValue => [
  label,
  typeof value === "number" ? formatMoney(value) : value,
];

const asShown = (anomaly: Anomaly): Anomaly => {
  const { detail } = anomaly;
  if (detail?.type !== "compare") return anomaly;
  return { ...anomaly, detail: { ...detail, expected: shown(detail.expected), found: shown(detail.found) } };
};

export const shownAnomalies = async (app: Pick<TestApp, "request">): Promise<Anomaly[]> =>
  ((await (await app.request("/api/anomalies/anomalies")).json()) as AnomaliesData).anomalies.map(asShown);
