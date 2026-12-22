// One anomaly for the person who asks, its detail (ADR-0052 §1, RF-AN-04): 404 anomaly_not_found when they do not
// see it (visibleAnomaly).
import type { Kysely } from "kysely";
import type { AnomalyRow, AnomalyViewer } from "../shared/types";
import type { AnomalySetup } from "./anomalySetup";
import type { AnomalyTables } from "./tables";
import { visibleAnomaly } from "./visibleAnomaly";

export const readAnomaly = async (
  db: Kysely<AnomalyTables>,
  setup: AnomalySetup,
  request: { id: string; viewer: AnomalyViewer },
): Promise<AnomalyRow> => (await visibleAnomaly(db, setup, request)).row;
