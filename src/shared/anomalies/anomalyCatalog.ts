// Every kind of anomaly of Ferrebress (RF-AN-03, ADR-0052 §1, §2 and §8): each area's, imported one by one so each
// keeps the type of its data, joined with the anomalies module's buildKinds, which throws on a repeated id or a kind
// without a permission; with the module's generic kinds: the unexpected errors and security. anomalyReviewers: every permission
// that reviews some kind (the routes' guards; the ones that see: anomalySeers.ts); anomalySeerOf: the one that sees a kind (the «Ver» buttons of other screens).
import { buildKinds } from "@modules/anomalies/shared/buildKinds";
import { genericKinds } from "@modules/anomalies/shared/genericKinds";
import { reviewersOf } from "@modules/anomalies/shared/visibleKinds";
import type { AnomalyKinds } from "@modules/anomalies/shared/types";
import { auditAnomalyKinds } from "../audit/auditAnomalyKinds";
import { auditTroubleKinds } from "../audit/auditTroubleKinds";
import { backupAnomalyKinds } from "../backup/backupAnomalyKinds";
import { mailAnomalyKinds } from "../mail/mailAnomalyKinds";
import { secretAnomalyKinds } from "../secrets/secretAnomalyKinds";
import { cashAnomalyKinds } from "./kinds/cashAnomalyKinds";
import { listAnomalyKinds } from "./kinds/listAnomalyKinds";
import { offlineAnomalyKinds } from "./kinds/offlineAnomalyKinds";
import { payslipAnomalyKinds } from "./kinds/payslipAnomalyKinds";
import { purchaseAnomalyKinds } from "./kinds/purchaseAnomalyKinds";
import { saleAnomalyKinds } from "./kinds/saleAnomalyKinds";
import { stockAnomalyKinds } from "./kinds/stockAnomalyKinds";
import type { AnomalyType } from "./types";

// Each kind under its id, typed by its data: what openAnomaly takes and Anomalías reads.
export const anomalyKindsById = {
  ...listAnomalyKinds,
  ...purchaseAnomalyKinds,
  ...saleAnomalyKinds,
  ...cashAnomalyKinds,
  ...offlineAnomalyKinds,
  ...stockAnomalyKinds,
  ...payslipAnomalyKinds,
  ...backupAnomalyKinds,
  ...mailAnomalyKinds,
  ...secretAnomalyKinds,
  ...auditAnomalyKinds,
  ...auditTroubleKinds,
};

export const anomalyCatalog: AnomalyKinds = buildKinds(
  Object.values(anomalyKindsById),
  genericKinds({ errors: "anomalies.errors", security: "anomalies.security" }),
);

export const anomalyReviewers: string[] = reviewersOf(anomalyCatalog);

export const anomalySeerOf = (type: AnomalyType): string => anomalyKindsById[type].seeWith;
