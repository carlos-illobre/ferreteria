// RF-PN-05, CU-22 step 3: adds a node of the basic set, or an annotation, centred where it goes, with a new id and
// no name. Inside a participant it lands in the lane holding its centre, and the participant grows to hold it.
import type { Annotation, BpmnModel, BpmnNode, NodeKind, Point } from "../shared/types";
import type { EditorChange } from "./editorChange";
import { fitParticipant } from "./fitParticipant";
import { freshId, idPrefixes } from "./freshId";
import { shapeSizes } from "./shapeSizes";

const boxAround = (kind: NodeKind | "annotation", centre: Point) => {
  const { width, height } = shapeSizes[kind];
  return { x: Math.round(centre.x - width / 2), y: Math.round(centre.y - height / 2), width, height };
};

export const addNode = (model: BpmnModel, kind: NodeKind | "annotation", centre: Point): EditorChange => {
  const id = freshId(model)(idPrefixes[kind]);
  const bounds = boxAround(kind, centre);
  if (kind === "annotation") {
    const annotation: Annotation = { id, text: "", bounds };
    return { model: { ...model, annotations: [...model.annotations, annotation] }, id };
  }
  const node: BpmnNode = { id, kind, name: "", bounds, label: null };
  return { model: fitParticipant({ ...model, nodes: [...model.nodes, node] }), id };
};
