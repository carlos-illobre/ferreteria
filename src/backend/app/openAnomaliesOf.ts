// CU-03, RF-AN-01, RF-AN-04: the anomalies neither closed by themselves nor reviewed, of the kinds the person sees: the
// menu's badge on Anomalías and, in Reportes, «anomalías abiertas» (CU-16, RF-RE-02). Glue over the anomalies module's
// count (ADR-0052 §8).
import type { Kysely } from "kysely";
import { countOpen } from "@modules/anomalies/server/countOpen";
import type { AnomalyViewer } from "@modules/anomalies/shared/types";
import type { Database } from "@backend/db/schema";
import { anomalySetup } from "./anomalies";

export const openAnomaliesOf = async (db: Kysely<Database>, viewer: AnomalyViewer): Promise<number> =>
  countOpen(db, anomalySetup, viewer);
