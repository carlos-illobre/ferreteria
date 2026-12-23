// Creates a diagram whose first version is a file (RF-PN-08 «Guardar el mío como copia», RF-PN-19): the file is read,
// checked and written again as a save does it (writtenXml), so the new diagram starts at version 1 with that drawing
// and no empty version before it. Every rule of a creation holds: the name never repeats (409 diagram_name_taken)
// and it counts in the total room (409 diagrams_space_full). The draft comes checked with diagramDraftSchema.
import type { DiagramDraft, DiagramRef } from "../shared/diagramSchemas";
import type { BpmnNotice } from "../shared/types";
import type { BpmnWrite } from "./bpmnWrite";
import { insertDiagram } from "./insertDiagram";
import { writtenXml } from "./writtenXml";

export interface CreatedDiagram extends DiagramRef {
  notices: BpmnNotice[];
}

export const createDiagramFromXml = async (
  write: BpmnWrite,
  { id, draft, source }: { id: string; draft: DiagramDraft; source: string | Uint8Array },
): Promise<CreatedDiagram> => {
  const written = await writtenXml(write, source);
  await insertDiagram(write, { id, draft, written });
  return { id, version: 1, notices: written.notices };
};
