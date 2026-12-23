// Every diagram, by name, without its XML (RF-PN-01, ADR-0051 §4 «GET /list»).
import type { Kysely } from "kysely";
import { diagramSummary, type DiagramSummary, summaryColumns } from "./diagramSummary";
import type { BpmnTables } from "./tables";

export const listDiagrams = async (db: Kysely<BpmnTables>): Promise<DiagramSummary[]> => {
  const rows = await db.selectFrom("bpmn_diagram").select(summaryColumns).orderBy("name_key").execute();
  return rows.map(diagramSummary);
};
