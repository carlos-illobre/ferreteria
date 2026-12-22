// One anomaly and its kind, if the person sees it (ADR-0052 §1, RF-AN-04): one of a kind they do not see, or of a
// kind the host no longer declares, does not exist for them (404 anomaly_not_found, as one that does not exist).
import type { Kysely } from "kysely";
import type { AnomalyKindDeclaration, AnomalyRow, AnomalyViewer } from "../shared/types";
import { AnomalyError } from "./anomalyError";
import { anomalyRowOf } from "./anomalyRowOf";
import type { AnomalySetup } from "./anomalySetup";
import type { AnomalyTables } from "./tables";

export const visibleAnomaly = async (
  db: Kysely<AnomalyTables>,
  setup: AnomalySetup,
  { id, viewer }: { id: string; viewer: AnomalyViewer },
): Promise<{ row: AnomalyRow; kind: AnomalyKindDeclaration }> => {
  const row = await db.selectFrom("anomaly").selectAll().where("id", "=", id).executeTakeFirst();
  const kind = row && setup.kinds.get(row.type);
  if (!row || !kind || !viewer.can(kind.seeWith))
    throw new AnomalyError(404, "anomaly_not_found", "The anomaly does not exist.");
  return { row: anomalyRowOf(row), kind };
};
