// Every kind of anomaly of Ferrebress (RF-AN-03, ADR-0052 §1, §2 and §8): each area's, imported one by one so each
// keeps the type of its data, joined with the anomalies module's buildKinds, which throws on a repeated id or a kind
// without a permission. anomalySeers: every permission that sees some kind (the menu); anomalySeerOf: the one that
// sees a kind (the «Ver» buttons of other screens).
import { buildKinds } from "@modules/anomalies/shared/buildKinds";
import { seersOf } from "@modules/anomalies/shared/visibleKinds";
import type { AnomalyKinds } from "@modules/anomalies/shared/types";
import { listAnomalyKinds } from "./kinds/listAnomalyKinds";
import { purchaseAnomalyKinds } from "./kinds/purchaseAnomalyKinds";
import { readingAnomalyKinds } from "./kinds/readingAnomalyKinds";
import { saleAnomalyKinds } from "./kinds/saleAnomalyKinds";
import { stockAnomalyKinds } from "./kinds/stockAnomalyKinds";
import type { AnomalyType } from "./types";

// Each kind under its id, typed by its data: what openAnomaly takes and Anomalías reads.
export const anomalyKindsById = {
  ...listAnomalyKinds,
  ...purchaseAnomalyKinds,
  ...readingAnomalyKinds,
  ...saleAnomalyKinds,
  ...stockAnomalyKinds,
};

// The module's generic kinds (errors and security) join once their permissions exist (ADR-0052 §9, steps 3 and 5).
export const anomalyCatalog: AnomalyKinds = buildKinds(Object.values(anomalyKindsById), []);

export const anomalySeers: string[] = seersOf(anomalyCatalog);

export const anomalySeerOf = (type: AnomalyType): string => anomalyKindsById[type].seeWith;
