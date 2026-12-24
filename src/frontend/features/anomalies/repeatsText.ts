// CU-03 RF-AN-06: how many times an anomaly that repeats happened and the last one: «12 veces · la última, hoy
// 10:05» on the open anomaly, «12 veces · hoy 10:05» in the list.
import type { AnomalyRepeats } from "@shared/anomalies/types";

export const repeatsText = ({ times, last }: AnomalyRepeats, isShort = false): string =>
  `${times} veces · ${isShort ? "" : "la última, "}${last}`;
