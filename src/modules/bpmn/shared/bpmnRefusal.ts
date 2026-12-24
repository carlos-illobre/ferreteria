// Builds a refusal of a file or a model (RF-PN-11, RF-PN-19) with its plain English message; the host shows its own
// words for the code.
import type { BpmnRefusal, BpmnRefusalCode, UnsupportedElement } from "./types";

const messages: Record<BpmnRefusalCode, string> = {
  not_bpmn: "The file is not a BPMN 2.0 diagram.",
  doctype_not_allowed: "The file has a DOCTYPE, an entity or a processing instruction.",
  unsupported_elements: "The file has elements this editor does not draw:",
  too_many_participants: "The file has more than one participant.",
  nested_lanes: "The file has lanes inside lanes.",
  no_diagram_drawing: "The file does not bring the drawing of the diagram.",
  broken_diagram: "The file has errors and cannot be opened.",
  too_many_elements: "The diagram has more elements than allowed:",
  too_many_lanes: "The participant has more lanes than allowed:",
  diagram_too_large: "The diagram is larger than allowed, in bytes:",
};

interface RefusalDetails {
  limit?: number;
  elements?: UnsupportedElement[];
}

const detailText = ({ limit, elements }: RefusalDetails): string =>
  elements ? elements.map(({ element, count }) => ` ${element} (${count})`).join(",") : ` ${limit}`;

export const bpmnRefusal = (code: BpmnRefusalCode, details?: RefusalDetails): BpmnRefusal =>
  details
    ? { code, message: messages[code] + detailText(details), ...details }
    : { code, message: messages[code] };
