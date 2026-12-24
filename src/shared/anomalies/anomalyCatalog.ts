// Every kind of anomaly of Ferrebress (RF-AN-03, ADR-0052 §1, §2 and §8): each area's, imported one by one so each
// keeps the type of its data, joined with the anomalies module's buildKinds, which throws on a repeated id or a kind
// without a permission. anomalySeers and anomalyReviewers: every permission that sees or reviews some kind (the
// menu, the routes' guards); anomalySeerOf: the one that sees a kind (the «Ver» buttons of other screens).
import { buildKinds } from "@modules/anomalies/shared/buildKinds";
import { reviewersOf, seersOf } from "@modules/anomalies/shared/visibleKinds";
import type { AnomalyKinds } from "@modules/anomalies/shared/types";
import { backupAnomalyKinds } from "../backup/backupAnomalyKinds";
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
  ...backupAnomalyKinds,
};

// Without the module's generic kinds yet (ADR-0052 §9, step 5).
export const anomalyCatalog: AnomalyKinds = buildKinds(Object.values(anomalyKindsById), []);

// RF-AN-04: the permissions of the errors and of security open Anomalías although no kind of theirs is declared yet:
// whoever holds only these sees it empty.
const awaitingKinds = ["anomalies.errors", "anomalies.security"];

const withAwaiting = (permissions: string[]): string[] => [...new Set([...permissions, ...awaitingKinds])];

export const anomalySeers: string[] = withAwaiting(seersOf(anomalyCatalog));

export const anomalyReviewers: string[] = withAwaiting(reviewersOf(anomalyCatalog));

export const anomalySeerOf = (type: AnomalyType): string => anomalyKindsById[type].seeWith;
