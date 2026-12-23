// What an operation that adds something gives back (RF-PN-05): the new model and the id of what it added, so the
// editor selects it.
import type { BpmnModel } from "../shared/types";

export interface EditorChange {
  model: BpmnModel;
  id: string;
}
