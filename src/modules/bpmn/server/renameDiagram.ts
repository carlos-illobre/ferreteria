// Changes a diagram's name and description (ADR-0051 §4 «POST /rename»): only if nobody saved it since the screen
// opened it (409 diagram_changed; 404 diagram_not_found if it is gone), and to a name no other diagram has, whatever
// its case or accents (409 diagram_name_taken). The drawing and its version stay as they are: the version counts the
// drawings saved (RF-PN-07). S6 SRV-6: also only if its name and description are still the ones the screen read
// (read), so two renames at once never overwrite each other unseen; who renamed it and when become its last change.
// The draft comes checked with diagramDraftSchema.
import type { DiagramDraft, DiagramRef } from "../shared/diagramSchemas";
import type { BpmnWrite } from "./bpmnWrite";
import { diagramNameKey } from "./diagramNameKey";
import { diagramRefusals } from "./diagramRefusals";

export const renameDiagram = async (
  { db, userId, now }: BpmnWrite,
  { id, version, draft, read }: DiagramRef & { draft: DiagramDraft; read: DiagramDraft },
): Promise<DiagramRef> => {
  const nameKey = diagramNameKey(draft.name);
  const other = await db
    .selectFrom("bpmn_diagram")
    .select("id")
    .where("name_key", "=", nameKey)
    .where("id", "!=", id)
    .executeTakeFirst();
  if (other) throw diagramRefusals.nameTaken();
  const { numUpdatedRows } = await db
    .updateTable("bpmn_diagram")
    .set({
      name: draft.name,
      name_key: nameKey,
      description: draft.description,
      updated_at: now,
      updated_by: userId,
    })
    .where("id", "=", id)
    .where("version", "=", version)
    .where("name", "=", read.name)
    .where("description", "=", read.description)
    .executeTakeFirstOrThrow();
  if (numUpdatedRows === 0n) throw await diagramRefusals.missed(db, id);
  return { id, version };
};
