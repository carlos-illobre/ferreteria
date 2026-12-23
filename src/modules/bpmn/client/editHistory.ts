// RF-PN-05, «deshacer y rehacer todo lo hecho desde que se abrió» (ADR-0051 §3): every model since the editor
// opened, without a limit. Each change is a new model sharing what did not change, so a step costs only what it
// changed; the steps live in linked stacks, so recording one copies nothing. A change that changes nothing (the same
// model) is no step.
import type { BpmnModel } from "../shared/types";

interface Stack {
  model: BpmnModel;
  rest: Stack | null;
}

export interface EditHistory {
  present: BpmnModel;
  past: Stack | null;
  future: Stack | null;
}

const start = (model: BpmnModel): EditHistory => ({ present: model, past: null, future: null });

const record = (steps: EditHistory, model: BpmnModel): EditHistory =>
  model === steps.present
    ? steps
    : { present: model, past: { model: steps.present, rest: steps.past }, future: null };

const undo = (steps: EditHistory): EditHistory =>
  steps.past
    ? {
        present: steps.past.model,
        past: steps.past.rest,
        future: { model: steps.present, rest: steps.future },
      }
    : steps;

const redo = (steps: EditHistory): EditHistory =>
  steps.future
    ? {
        present: steps.future.model,
        past: { model: steps.present, rest: steps.past },
        future: steps.future.rest,
      }
    : steps;

const canUndo = (steps: EditHistory): boolean => steps.past !== null;
const canRedo = (steps: EditHistory): boolean => steps.future !== null;

export const editHistory = { start, record, undo, redo, canUndo, canRedo };
