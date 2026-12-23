// A model with some of its lists replaced, or the same model when none changed (ADR-0051 §3, «Deshacer»): a change
// that changes nothing is not one more step to undo.
import type { BpmnModel } from "../shared/types";

export const patchModel = (model: BpmnModel, patch: Partial<BpmnModel>): BpmnModel =>
  (Object.keys(patch) as (keyof BpmnModel)[]).every((key) => patch[key] === model[key])
    ? model
    : { ...model, ...patch };
