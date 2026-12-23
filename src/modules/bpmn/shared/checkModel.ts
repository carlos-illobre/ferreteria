// Checks a whole model, as the server does before saving and the reader after reading (ADR-0051 §6, step 5): the
// number of elements (RF-PN-13), one participant at most, and that each element and each link is sound
// (broken_diagram). Gives the first refusal, or null.
import { bpmnRefusal } from "./bpmnRefusal";
import { hasValidLinks } from "./hasValidLinks";
import { hasValidParts } from "./hasValidParts";
import { modelIds } from "./modelIds";
import type { BpmnLimits, BpmnModel, BpmnRefusal } from "./types";

export const checkModel = (model: BpmnModel, limits: BpmnLimits): BpmnRefusal | null => {
  if (modelIds(model).length > limits.maxElements) {
    return bpmnRefusal("too_many_elements", { limit: limits.maxElements });
  }
  if (model.participants.length > 1) return bpmnRefusal("too_many_participants");
  return hasValidParts(model) && hasValidLinks(model) ? null : bpmnRefusal("broken_diagram");
};
