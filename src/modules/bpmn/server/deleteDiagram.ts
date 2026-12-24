// Deletes a diagram with all its versions (RF-PN-09, ADR-0051 §4 «POST /delete», §5): only if nobody saved it since
// the screen opened it, nor renamed it since the screen read its name and description (409 diagram_changed, S6
// SRV-6); 404 diagram_not_found if it is gone. There is no bin: it comes back only with a backup. Says how many
// versions went with it.
import type { DiagramDraft, DiagramRef } from "../shared/diagramSchemas";
import type { BpmnWrite } from "./bpmnWrite";
import { diagramRefusals } from "./diagramRefusals";

export const deleteDiagram = async (
  { db }: BpmnWrite,
  { id, version, read }: DiagramRef & { read: DiagramDraft },
): Promise<number> => {
  const { numDeletedRows } = await db
    .deleteFrom("bpmn_diagram")
    .where("id", "=", id)
    .where("version", "=", version)
    .where("name", "=", read.name)
    .where("description", "=", read.description)
    .executeTakeFirstOrThrow();
  if (numDeletedRows === 0n) throw await diagramRefusals.missed(db, id);
  const versions = await db
    .deleteFrom("bpmn_diagram_version")
    .where("diagram_id", "=", id)
    .executeTakeFirstOrThrow();
  return Number(versions.numDeletedRows);
};
