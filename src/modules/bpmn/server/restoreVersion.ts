// «Volver a esta versión» (RF-PN-07, ADR-0051 §4 «POST /restore»): an earlier version saved again as the diagram's
// new one, with every rule of a save (saveDiagramXml). 404 diagram_not_found if that version is not kept.
import type { DiagramRef } from "../shared/diagramSchemas";
import type { BpmnWrite } from "./bpmnWrite";
import { readVersion } from "./readVersion";
import { saveDiagramXml, type SavedDiagram } from "./saveDiagramXml";

export const restoreVersion = async (
  write: BpmnWrite,
  { id, version, from }: DiagramRef & { from: number },
): Promise<SavedDiagram> => {
  const { xml } = await readVersion(write.db, { id, version: from });
  return saveDiagramXml(write, { id, version, source: xml });
};
