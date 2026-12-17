// Tests only (ADR-0046): the store of Anomalías loaded from its mocks, as the screen loads it.
import type { Anomaly } from "@shared/anomalies/types";
import type { AnomaliesStore } from "./AnomaliesContext";
import { anomaliesActions, countOpen } from "./anomaliesActions";
import { listAnomalies } from "./api";
import { createAnomalies } from "./createAnomalies";

export const loaded = async (isPhone = false): Promise<AnomaliesStore> => {
  const items = await listAnomalies();
  const anomalies = createAnomalies(items, isPhone);
  countOpen(items);
  return { ...anomalies, ...anomaliesActions(anomalies) };
};

export const byId = (store: AnomaliesStore, id: string): Anomaly =>
  store.items.value.find((anomaly) => anomaly.id === id) as Anomaly;
