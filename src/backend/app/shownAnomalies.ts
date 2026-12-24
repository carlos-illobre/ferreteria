// Tests only (ADR-0046): the anomalies as Anomalías shows them (GET /api/anomalies/anomalies, CU-03), so a use case's
// test reads back what it opened the way the screen reads it (RF-AN-01): a compared amount as its text («−$ 5.000»),
// page after page.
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

// Every page, as «Ver más antiguas» brings them (S5 SRV-10).
export const shownAnomalies = async (app: Pick<TestApp, "request">): Promise<Anomaly[]> => {
  const shownList: Anomaly[] = [];
  let after: string | undefined = "";
  while (after !== undefined) {
    // Empty, it is the first one.
    const answer: Response = await app.request(`/api/anomalies/anomalies?after=${after}`);
    const page = (await answer.json()) as AnomaliesData;
    shownList.push(...page.anomalies.map(asShown));
    after = page.next;
  }
  return shownList;
};
