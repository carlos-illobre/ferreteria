// CU-03, RF-AN-01: the anomalies neither closed by themselves nor reviewed: the menu's badge on Anomalías and, in
// Reportes, «anomalías abiertas» (CU-16, RF-RE-02). Glue over the anomalies module's count (ADR-0052 §8).
import type { Kysely } from "kysely";
import { countOpen } from "@modules/anomalies/server/countOpen";
import type { AnomalyViewer } from "@modules/anomalies/shared/types";
import type { Database } from "@backend/db/schema";
import { anomalySetup } from "./anomalies";

// ADR-0052 §9, step 2: every kind counts, for whoever asks, until each person sees only their own kinds (step 3).
const sees = (): boolean => true;
const everyKind: AnomalyViewer = { userId: "", can: sees, require: sees };

export const openAnomaliesOf = async (db: Kysely<Database>): Promise<number> =>
  countOpen(db, anomalySetup, everyKind);
