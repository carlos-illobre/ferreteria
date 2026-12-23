// Creates a diagram with a name, a description and emptyModel (RF-PN-01, ADR-0051 §4 «POST /create»), at version 1.
// The name never repeats, whatever its case or accents (409 diagram_name_taken), and it counts in the total room
// (409 diagrams_space_full). The draft comes checked with diagramDraftSchema; the id is the host's.
import type { DiagramDraft, DiagramRef } from "../shared/diagramSchemas";
import { emptyModel } from "../shared/emptyModel";
import { writeBpmn } from "../shared/writeBpmn";
import type { BpmnWrite } from "./bpmnWrite";
import { insertDiagram } from "./insertDiagram";
import { writtenXml } from "./writtenXml";

export const createDiagram = async (
  write: BpmnWrite,
  { id, draft }: { id: string; draft: DiagramDraft },
): Promise<DiagramRef> => {
  const written = await writtenXml(write, writeBpmn(emptyModel(), write.exporter));
  await insertDiagram(write, { id, draft, written });
  return { id, version: 1 };
};
