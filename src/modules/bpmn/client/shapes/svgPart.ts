// One piece of a drawn element (RF-PN-02): an SVG shape or a line of text, with the name of its part. The editor
// draws it with the part's class (colours from --bpmn-*, bpmnEditor.css) and the image with the part's light colours
// (diagramImage), so both draw the same geometry. text is always plain text, never markup (RF-PN-19).
export type PartName =
  | "bpmnStartEvent"
  | "bpmnEndEvent"
  | "bpmnTask"
  | "bpmnGateway"
  | "bpmnMarker"
  | "bpmnName"
  | "bpmnPool"
  | "bpmnPoolBand"
  | "bpmnLane"
  | "bpmnFlowLine"
  | "bpmnArrow"
  | "bpmnAssociation"
  | "bpmnNote";

export interface SvgPart {
  tag: "rect" | "circle" | "path" | "text";
  part: PartName;
  attrs: Record<string, number | string>;
  text?: string;
}
