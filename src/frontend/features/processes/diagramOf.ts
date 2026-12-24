// CU-22: the diagram with its drawing, from the server; null once it is gone (deleted by someone else). S6 UI-3: a
// drawing the device cannot read is marked so, and the screen says it instead of showing an empty diagram that
// someone could edit and save over it.
import { readBpmn } from "@modules/bpmn/shared/readBpmn";
import { getDiagram } from "./api";
import { canvasLimits } from "./canvasLimits";
import type { OpenDiagram } from "./processesTypes";

export const diagramOf = async (id: string): Promise<OpenDiagram | null> => {
  const diagram = (await getDiagram(id))?.diagram;
  return diagram ? { ...diagram, isUnreadable: "code" in readBpmn(diagram.xml, canvasLimits) } : null;
};
