// The ids writeBpmn gives the parts of a file that are not in the model (ADR-0051 §2). A drawing's id is its
// element's with «_di» at the end, so no model id may take these nor end like that (isValidId).
export const writtenIds = {
  definitions: "Definitions_1",
  collaboration: "Collaboration_1",
  process: "Process_1",
  laneSet: "LaneSet_1",
  diagram: "BPMNDiagram_1",
  plane: "BPMNPlane_1",
  drawingSuffix: "_di",
} as const;
