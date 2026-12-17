// CU-03: the stored key of an anomaly carries its type, so two use cases never share one by chance.
import type { AnomalyType } from "@shared/anomalies/types";

export const anomalyKey = (type: AnomalyType, key: string): string => `${type}:${key}`;
