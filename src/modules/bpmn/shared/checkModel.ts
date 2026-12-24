// Checks a whole model, as the server does before saving and the reader after reading (ADR-0051 §6, step 5): the
// number of elements (RF-PN-13), one participant at most with up to laneMax lanes (S6 SRV-1: who does each thing in a
// business fits well in fewer; more only made writing slow), and that each element and each link is sound
// (broken_diagram). Gives the first refusal, or null.
import { bpmnRefusal } from "./bpmnRefusal";
import { hasValidLinks } from "./hasValidLinks";
import { hasValidParts } from "./hasValidParts";
import { modelIds } from "./modelIds";
import type { BpmnLimits, BpmnModel, BpmnRefusal } from "./types";

export const laneMax = 50;

const lanesOf = (model: BpmnModel): number =>
  model.participants.reduce((sum, { lanes }) => sum + lanes.length, 0);

// How many there are of each thing: elements, participants and lanes.
const countRefusal = (model: BpmnModel, limits: BpmnLimits): BpmnRefusal | null => {
  if (modelIds(model).length > limits.maxElements) {
    return bpmnRefusal("too_many_elements", { limit: limits.maxElements });
  }
  if (model.participants.length > 1) return bpmnRefusal("too_many_participants");
  return lanesOf(model) > laneMax ? bpmnRefusal("too_many_lanes", { limit: laneMax }) : null;
};

export const checkModel = (model: BpmnModel, limits: BpmnLimits): BpmnRefusal | null =>
  countRefusal(model, limits) ??
  (hasValidParts(model) && hasValidLinks(model) ? null : bpmnRefusal("broken_diagram"));
