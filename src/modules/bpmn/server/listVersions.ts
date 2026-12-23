// The earlier versions of a diagram, newest first, with when and who saved each (RF-PN-07, ADR-0051 §4
// «GET /versions/:id»); 404 diagram_not_found if the diagram is not there. savedBy is the host's user id.
import type { Kysely } from "kysely";
import { diagramRefusals } from "./diagramRefusals";
import type { BpmnTables } from "./tables";

export interface DiagramVersionSummary {
  version: number;
  xmlBytes: number;
  savedAt: string;
  savedBy: string;
}

export const listVersions = async (db: Kysely<BpmnTables>, id: string): Promise<DiagramVersionSummary[]> => {
  const diagram = await db.selectFrom("bpmn_diagram").select("id").where("id", "=", id).executeTakeFirst();
  if (!diagram) throw diagramRefusals.notFound();
  const rows = await db
    .selectFrom("bpmn_diagram_version")
    .select(["version", "xml_bytes", "saved_at", "saved_by"])
    .where("diagram_id", "=", id)
    .orderBy("version", "desc")
    .execute();
  return rows.map((row) => ({
    version: row.version,
    xmlBytes: row.xml_bytes,
    savedAt: row.saved_at,
    savedBy: row.saved_by,
  }));
};
