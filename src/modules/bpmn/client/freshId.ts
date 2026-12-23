// New ids for what the editor adds (ADR-0051 §2): «<prefix>_<n>», the first n that neither the model nor an id
// already given by the same maker has. Every prefix gives ids the module keeps (isValidId).
import { modelIds } from "../shared/modelIds";
import type { BpmnModel, NodeKind } from "../shared/types";

export const idPrefixes: Record<NodeKind | "annotation", string> = {
  start: "StartEvent",
  end: "EndEvent",
  task: "Task",
  exclusive: "Gateway",
  parallel: "Gateway",
  annotation: "TextAnnotation",
};

export const freshId = (model: BpmnModel): ((prefix: string) => string) => {
  const used = new Set(modelIds(model));
  return (prefix) => {
    let n = 1;
    while (used.has(`${prefix}_${n}`)) n += 1;
    used.add(`${prefix}_${n}`);
    return `${prefix}_${n}`;
  };
};
