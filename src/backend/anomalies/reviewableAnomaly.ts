// CU-03, RF-AN-04, RF-US-29 (ADR-0052 §1): the anomaly the person is about to review or fix. One of a kind they do not
// see is 404 anomaly_not_found, as one that does not exist; one they see without its permission to review, the access
// module's refusal: 403 no_permission, or confirm_needed when it waits for a confirmation.
import type { Context } from "hono";
import { visibleAnomaly } from "@modules/anomalies/server/visibleAnomaly";
import type { AnomalyRow } from "@modules/anomalies/shared/types";
import { anomalySetup, viewerOf } from "@backend/app/anomalies";
import type { AppEnv } from "@backend/app/appEnv";

export const reviewableAnomaly = async (c: Context<AppEnv>, id: string): Promise<AnomalyRow> => {
  const viewer = viewerOf(c);
  const { row, kind } = await visibleAnomaly(c.var.db, anomalySetup, { id, viewer });
  viewer.require(kind.reviewWith);
  return row;
};
