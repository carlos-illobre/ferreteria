// The anomalies a person sees (ADR-0052 §1, RF-AN-01, RF-AN-04): only the kinds whose permission they hold, filtered
// in the query; open ones first (neither reviewed nor closed), each part newest first. Without a visible kind,
// nothing is asked.
import type { Kysely } from "kysely";
import type { AnomalyRow, AnomalyViewer } from "../shared/types";
import { visibleKinds } from "../shared/visibleKinds";
import { anomalyRowOf } from "./anomalyRowOf";
import type { AnomalySetup } from "./anomalySetup";
import type { AnomalyTables } from "./tables";

const isOpen = (row: AnomalyRow): boolean => !row.reviewedAt && !row.closedAt;

export const listAnomalies = async (
  db: Kysely<AnomalyTables>,
  setup: AnomalySetup,
  viewer: AnomalyViewer,
): Promise<AnomalyRow[]> => {
  const kinds = visibleKinds(setup.kinds, viewer).map(({ id }) => id);
  if (kinds.length === 0) return [];
  const rows = (
    await db
      .selectFrom("anomaly")
      .selectAll()
      .where("type", "in", kinds)
      .orderBy("created_at", "desc")
      .orderBy("id", "desc")
      .execute()
  ).map(anomalyRowOf);
  return [...rows.filter(isOpen), ...rows.filter((row) => !isOpen(row))];
};
