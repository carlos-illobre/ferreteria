// CU-03, RF-AN-03: the look of every anomaly type of the MVP, from the use case that opens it.
import type { AnomalyType } from "@shared/anomalies/types";
import type { Look } from "./anomalyLook";
import { backupLooks } from "./backupLooks";
import { backupTestLooks } from "./backupTestLooks";
import { listLooks } from "./listLooks";
import { purchaseLooks } from "./purchaseLooks";
import { readingLooks } from "./readingLooks";
import { saleLooks } from "./saleLooks";
import { stockLooks } from "./stockLooks";

export const anomalyLooks: Record<AnomalyType, Look> = {
  ...listLooks,
  ...purchaseLooks,
  ...readingLooks,
  ...saleLooks,
  ...stockLooks,
  ...backupLooks,
  ...backupTestLooks,
};
