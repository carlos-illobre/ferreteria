// Tests only (ADR-0046): the store of Anomalías loaded from its mocks, as the screen loads it.
import type { Anomaly } from "@shared/anomalies/types";
import type { AnomaliesStore } from "./AnomaliesContext";
import { anomaliesActions } from "./anomaliesActions";
import { countOpen } from "./anomaliesPaging";
import { listAnomalies } from "./api";
import { createAnomalies, firstQuery } from "./createAnomalies";

export const loaded = async (isPhone = false): Promise<AnomaliesStore> => {
  const data = await listAnomalies(firstQuery(isPhone));
  const anomalies = createAnomalies(data, isPhone);
  countOpen(data.open);
  return { ...anomalies, ...anomaliesActions(anomalies) };
};

export const byId = (store: AnomaliesStore, id: string): Anomaly =>
  store.items.value.find((anomaly) => anomaly.id === id) as Anomaly;
