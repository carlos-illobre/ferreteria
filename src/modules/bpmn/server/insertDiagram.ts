// The insert both ways of creating a diagram share (RF-PN-01, RF-PN-13): a diagram at version 1 with a written XML.
// The unique name_key decides, so two creations with the same name at once never both enter (409
// diagram_name_taken); the new one counts in the total room (409 diagrams_space_full).
import type { DiagramDraft } from "../shared/diagramSchemas";
import type { BpmnWrite } from "./bpmnWrite";
import { diagramNameKey } from "./diagramNameKey";
import { diagramRefusals } from "./diagramRefusals";
import { requireSpace } from "./requireSpace";
import type { WrittenXml } from "./writtenXml";

export const insertDiagram = async (
  write: BpmnWrite,
  { id, draft, written }: { id: string; draft: DiagramDraft; written: WrittenXml },
): Promise<void> => {
  const { numInsertedOrUpdatedRows } = await write.db
    .insertInto("bpmn_diagram")
    .values({
      id,
      name: draft.name,
      name_key: diagramNameKey(draft.name),
      description: draft.description,
      xml: written.xml,
      xml_bytes: written.xmlBytes,
      xml_sha256: written.xmlSha256,
      elements: written.elements,
      version: 1,
      created_at: write.now,
      updated_at: write.now,
      updated_by: write.userId,
    })
    .onConflict((conflict) => conflict.column("name_key").doNothing())
    .executeTakeFirstOrThrow();
  if (numInsertedOrUpdatedRows === 0n) throw diagramRefusals.nameTaken();
  await requireSpace(write);
};
