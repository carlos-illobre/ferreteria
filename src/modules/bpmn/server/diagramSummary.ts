// A diagram as the list and the viewer show it (RF-PN-01, RF-PN-07): who changed it last and when, without its XML.
// updatedBy is the host's user id; the host turns it into a name.
import type { BpmnTables } from "./tables";

export interface DiagramSummary {
  id: string;
  name: string;
  description: string;
  version: number;
  xmlBytes: number;
  elements: number;
  createdAt: string;
  updatedAt: string;
  updatedBy: string;
}

export const summaryColumns = [
  "id",
  "name",
  "description",
  "version",
  "xml_bytes",
  "elements",
  "created_at",
  "updated_at",
  "updated_by",
] as const;

type SummaryRow = Pick<BpmnTables["bpmn_diagram"], (typeof summaryColumns)[number]>;

export const diagramSummary = (row: SummaryRow): DiagramSummary => ({
  id: row.id,
  name: row.name,
  description: row.description,
  version: row.version,
  xmlBytes: row.xml_bytes,
  elements: row.elements,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
  updatedBy: row.updated_by,
});
