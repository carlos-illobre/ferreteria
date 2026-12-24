// The BPMN module's model (ADR-0051 §2): exactly what the editor draws, the basic set of RF-PN-03, for the server and
// the browser alike. Coordinates are the diagram's (BPMN DI), in pixels.
export type NodeKind = "start" | "end" | "task" | "exclusive" | "parallel";

export interface Point {
  x: number;
  y: number;
}

export interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

// label: where the name is drawn, when it sits apart from the shape (events, gateways); null draws it inside.
export interface BpmnNode {
  id: string;
  kind: NodeKind;
  name: string;
  bounds: Bounds;
  label: Bounds | null;
}

// A sequence flow. waypoints: at least two, from the source's side to the target's.
export interface BpmnFlow {
  id: string;
  source: string;
  target: string;
  name: string;
  waypoints: Point[];
  label: Bounds | null;
}

// Lanes are stacked from the participant's top, in order, right of its name band (laneBounds).
export interface Lane {
  id: string;
  name: string;
  height: number;
}

export interface Participant {
  id: string;
  name: string;
  bounds: Bounds;
  lanes: Lane[];
}

export interface Annotation {
  id: string;
  text: string;
  bounds: Bounds;
}

// Joins an annotation to a node or a sequence flow (element). waypoints go from the element to the annotation.
export interface Association {
  id: string;
  annotation: string;
  element: string;
  waypoints: Point[];
}

// participants: a list, at most one today (checkModel). A node belongs to the lane holding its centre.
export interface BpmnModel {
  nodes: BpmnNode[];
  flows: BpmnFlow[];
  participants: Participant[];
  annotations: Annotation[];
  associations: Association[];
}

// RF-PN-13: the four numbers. The host gives them, cut to their bounds by clampBpmnLimits.
export interface BpmnLimits {
  maxBytes: number;
  maxElements: number;
  maxTotalBytes: number;
  // S6 SRV-2: diagrams there may be at once.
  maxDiagrams: number;
  versionsKept: number;
}

// An element of a file that the editor does not draw (RF-PN-11): a stable key the host turns into words
// («timerEvent» → «evento de tiempo») and how many the file has.
export interface UnsupportedElement {
  element: string;
  count: number;
}

export type BpmnRefusalCode =
  | "not_bpmn"
  | "doctype_not_allowed"
  | "unsupported_elements"
  | "too_many_participants"
  | "nested_lanes"
  | "no_diagram_drawing"
  | "broken_diagram"
  | "too_many_elements"
  | "too_many_lanes"
  | "diagram_too_large";

// Why a file or a model is refused (RF-PN-11, RF-PN-19). message is plain English for logs; the host shows its own
// words for the code. limit: the elements, lanes or bytes passed (too_many_elements, too_many_lanes,
// diagram_too_large).
export interface BpmnRefusal {
  code: BpmnRefusalCode;
  message: string;
  limit?: number;
  elements?: UnsupportedElement[];
}

// What a read changed (RF-PN-11): tasks of another type became tasks; data of other programs (extensions, colours,
// documentation, conditions) was removed.
export type BpmnNotice = { code: "tasks_converted"; count: number } | { code: "foreign_data_removed" };

export interface BpmnRead {
  model: BpmnModel;
  notices: BpmnNotice[];
}
