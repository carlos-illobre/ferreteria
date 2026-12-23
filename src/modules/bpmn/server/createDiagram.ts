// Creates a diagram with a name, a description and emptyModel (RF-PN-01, ADR-0051 §4 «POST /create»), at version 1.
// The name never repeats, whatever its case or accents (409 diagram_name_taken), and it counts in the total room
// (409 diagrams_space_full). The draft comes checked with diagramDraftSchema; the id is the host's.
import type { DiagramDraft, DiagramRef } from "../shared/diagramSchemas";
import { emptyModel } from "../shared/emptyModel";
import { writeBpmn } from "../shared/writeBpmn";
import type { BpmnWrite } from "./bpmnWrite";
import { diagramNameKey } from "./diagramNameKey";
import { diagramRefusals } from "./diagramRefusals";
import { requireSpace } from "./requireSpace";
import { writtenXml } from "./writtenXml";

export const createDiagram = async (
  write: BpmnWrite,
  { id, draft }: { id: string; draft: DiagramDraft },
): Promise<DiagramRef> => {
  const { xml, xmlBytes, xmlSha256, elements } = await writtenXml(
    write,
    writeBpmn(emptyModel(), write.exporter),
  );
  // The unique name_key decides, so two creations with the same name at once never both enter.
  const { numInsertedOrUpdatedRows } = await write.db
    .insertInto("bpmn_diagram")
    .values({
      id,
      name: draft.name,
      name_key: diagramNameKey(draft.name),
      description: draft.description,
      xml,
      xml_bytes: xmlBytes,
      xml_sha256: xmlSha256,
      elements,
      version: 1,
      created_at: write.now,
      updated_at: write.now,
      updated_by: write.userId,
    })
    .onConflict((conflict) => conflict.column("name_key").doNothing())
    .executeTakeFirstOrThrow();
  if (numInsertedOrUpdatedRows === 0n) throw diagramRefusals.nameTaken();
  await requireSpace(write);
  return { id, version: 1 };
};
