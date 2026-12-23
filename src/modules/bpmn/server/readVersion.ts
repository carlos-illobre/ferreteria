// One earlier version of a diagram with its XML, to see it (RF-PN-07, ADR-0051 §4 «GET /version/:id/:version»);
// 404 diagram_not_found if the diagram or that version is not there (a version past the ones kept is gone).
import type { Kysely } from "kysely";
import { diagramRefusals } from "./diagramRefusals";
import type { DiagramVersionSummary } from "./listVersions";
import type { BpmnTables } from "./tables";

export interface DiagramVersion extends DiagramVersionSummary {
  diagramId: string;
  xml: string;
}

export const readVersion = async (
  db: Kysely<BpmnTables>,
  { id, version }: { id: string; version: number },
): Promise<DiagramVersion> => {
  const row = await db
    .selectFrom("bpmn_diagram_version")
    .selectAll()
    .where("diagram_id", "=", id)
    .where("version", "=", version)
    .executeTakeFirst();
  if (!row) throw diagramRefusals.notFound();
  return {
    diagramId: row.diagram_id,
    version: row.version,
    xml: row.xml,
    xmlBytes: row.xml_bytes,
    savedAt: row.saved_at,
    savedBy: row.saved_by,
  };
};
