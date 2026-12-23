// The drawing part of a file (BPMN DI, ADR-0051 §2): the bounds and the label of each shape, and the waypoints and
// the label of each edge, by the id of the element they draw. Only the first diagram is read. A number that is not
// finite, a shape without bounds or two drawings of one element break the file.
import type { XmlElement } from "./parseXml";
import { type ChildHandlers, readChildren } from "./readChildren";
import type { ReadParts } from "./readParts";
import { Refused } from "./refused";
import type { Bounds, Point } from "./types";

export interface ReadShape {
  bounds: Bounds;
  label: Bounds | null;
  isVertical: boolean;
}

export interface ReadEdge {
  waypoints: Point[];
  label: Bounds | null;
}

export interface ReadDrawing {
  shapes: Map<string, ReadShape>;
  edges: Map<string, ReadEdge>;
}

const numberOf = (attrs: Record<string, string>, name: string): number => {
  const value = Number(attrs[name] ?? Number.NaN);
  if (!Number.isFinite(value)) throw new Refused("broken_diagram");
  return value;
};

const pointOf = ({ attrs }: XmlElement): Point => ({ x: numberOf(attrs, "x"), y: numberOf(attrs, "y") });

const boundsOf = (element: XmlElement): Bounds => ({
  ...pointOf(element),
  width: numberOf(element.attrs, "width"),
  height: numberOf(element.attrs, "height"),
});

// The label's bounds, if the element has a label with bounds.
const labelReader = (parts: ReadParts) => {
  let label: Bounds | null = null;
  const handlers: ChildHandlers = {
    "bpmndi:BPMNLabel": (element) =>
      readChildren(element, { "dc:Bounds": (b) => (label = boundsOf(b)) }, parts),
  };
  return { handlers, label: () => label };
};

const keep = <T>(drawn: Map<string, T>, element: XmlElement, value: T): void => {
  const id = element.attrs.bpmnElement ?? "";
  if (drawn.has(id)) throw new Refused("broken_diagram");
  drawn.set(id, value);
};

const readShape = (shape: XmlElement, parts: ReadParts, drawing: ReadDrawing): void => {
  const bounds: Bounds[] = [];
  const label = labelReader(parts);
  readChildren(shape, { ...label.handlers, "dc:Bounds": (b) => bounds.push(boundsOf(b)) }, parts);
  const [first] = bounds;
  if (!first) throw new Refused("broken_diagram");
  keep(drawing.shapes, shape, {
    bounds: first,
    label: label.label(),
    isVertical: shape.attrs.isHorizontal === "false",
  });
};

const readEdge = (edge: XmlElement, parts: ReadParts, drawing: ReadDrawing): void => {
  const waypoints: Point[] = [];
  const label = labelReader(parts);
  readChildren(edge, { ...label.handlers, "di:waypoint": (point) => waypoints.push(pointOf(point)) }, parts);
  keep(drawing.edges, edge, { waypoints, label: label.label() });
};

export const readDrawing = (diagram: XmlElement, parts: ReadParts): ReadDrawing => {
  const drawing: ReadDrawing = { shapes: new Map(), edges: new Map() };
  const plane: ChildHandlers = {
    "bpmndi:BPMNShape": (shape) => readShape(shape, parts, drawing),
    "bpmndi:BPMNEdge": (edge) => readEdge(edge, parts, drawing),
  };
  readChildren(diagram, { "bpmndi:BPMNPlane": (element) => readChildren(element, plane, parts) }, parts);
  return drawing;
};
