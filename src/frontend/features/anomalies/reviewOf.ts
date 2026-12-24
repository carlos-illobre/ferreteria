// CU-03 RF-AN-04 RF-US-22 RF-US-29: how the signed-in person reviews an anomaly, as the server says it for its kind.
import type { Anomaly } from "@shared/anomalies/types";

// «plain»: reviewed as always; «confirm»: confirming who acts first; «none»: only seen.
export type ReviewWay = "plain" | "confirm" | "none";

export const reviewOf = (anomaly: Anomaly): ReviewWay => anomaly.reviewMode ?? "plain";
