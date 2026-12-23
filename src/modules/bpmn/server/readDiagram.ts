// One diagram with its XML (RF-PN-01, ADR-0051 §4 «GET /diagram/:id»); 404 diagram_not_found if it is not there.
import type { Kysely } from "kysely";
import { diagramRefusals } from "./diagramRefusals";
import { diagramSummary, type DiagramSummary, summaryColumns } from "./diagramSummary";
import type { BpmnTables } from "./tables";

export interface StoredDiagram extends DiagramSummary {
  xml: string;
}

export const readDiagram = async (db: Kysely<BpmnTables>, id: string): Promise<StoredDiagram> => {
  const row = await db
    .selectFrom("bpmn_diagram")
    .select([...summaryColumns, "xml"])
    .where("id", "=", id)
    .executeTakeFirst();
  if (!row) throw diagramRefusals.notFound();
  return { ...diagramSummary(row), xml: row.xml };
};
