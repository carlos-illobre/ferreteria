// CU-03, RF-AN-03: the look of every kind of anomaly: the ones of each use case, and the anomalies module's.
import type { AnomalyType } from "@shared/anomalies/types";
import type { Look } from "./anomalyLook";
import { auditLooks } from "./auditLooks";
import { auditTroubleLooks } from "./auditTroubleLooks";
import { backupLooks } from "./backupLooks";
import { backupTestLooks } from "./backupTestLooks";
import { cashLooks } from "./cashLooks";
import { genericLooks } from "./genericLooks";
import { screenErrorLooks } from "./screenErrorLooks";
import { listLooks } from "./listLooks";
import { mailLooks } from "./mailLooks";
import { offlineLooks } from "./offlineLooks";
import { offlineReviewLook } from "./offlineReviewLook";
import { payslipLooks } from "./payslipLooks";
import { purchaseLooks } from "./purchaseLooks";
import { saleLooks } from "./saleLooks";
import { secretLooks } from "./secretLooks";
import { stockLooks } from "./stockLooks";

export type ShownKind = AnomalyType | keyof typeof genericLooks | keyof typeof screenErrorLooks;

export const anomalyLooks: Record<ShownKind, Look> = {
  ...genericLooks,
  ...screenErrorLooks,
  ...auditLooks,
  ...auditTroubleLooks,
  ...listLooks,
  ...purchaseLooks,
  ...saleLooks,
  ...cashLooks,
  ...offlineLooks,
  offlineForReview: offlineReviewLook,
  ...stockLooks,
  ...payslipLooks,
  ...backupLooks,
  ...backupTestLooks,
  ...mailLooks,
  ...secretLooks,
};
