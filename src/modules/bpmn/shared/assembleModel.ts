// Joins a file's model part with its drawing into the module's model (ADR-0051 §2). Every element must be drawn
// (no_diagram_drawing) and every drawing must draw an element; ids are unique; a flow has two points at least; an
// association joins an annotation with something else. Lanes go top to bottom; a vertical participant is not drawn.
import type { ReadDrawing, ReadEdge, ReadShape } from "./readDrawing";
import type { ReadParts } from "./readParts";
import { Refused } from "./refused";
import type { Association, BpmnModel, Participant } from "./types";

const drawn = <T>(drawings: Map<string, T>, id: string): T => {
  const drawing = drawings.get(id);
  if (!drawing) throw new Refused("no_diagram_drawing");
  return drawing;
};

const edgeOf = (drawing: ReadDrawing, id: string): ReadEdge => {
  const edge = drawn(drawing.edges, id);
  if (edge.waypoints.length < 2) throw new Refused("broken_diagram");
  return edge;
};

const horizontal = (shape: ReadShape): ReadShape => {
  if (shape.isVertical)
    throw new Refused("unsupported_elements", [{ element: "verticalParticipant", count: 1 }]);
  return shape;
};

const participantsOf = (parts: ReadParts, drawing: ReadDrawing): Participant[] =>
  parts.participants.map(({ id, name }) => ({
    id,
    name,
    bounds: horizontal(drawn(drawing.shapes, id)).bounds,
    lanes: parts.lanes
      .map((lane) => ({ ...lane, bounds: horizontal(drawn(drawing.shapes, lane.id)).bounds }))
      .sort((a, b) => a.bounds.y - b.bounds.y)
      .map((lane) => ({ id: lane.id, name: lane.name, height: lane.bounds.height })),
  }));

// Whichever end is the annotation; the points always run from the element to it.
const associationsOf = (parts: ReadParts, drawing: ReadDrawing): Association[] => {
  const annotations = new Set(parts.annotations.map(({ id }) => id));
  return parts.associations.map(({ id, source, target }) => {
    const { waypoints } = edgeOf(drawing, id);
    if (annotations.has(source) === annotations.has(target)) throw new Refused("broken_diagram");
    return annotations.has(target)
      ? { id, annotation: target, element: source, waypoints }
      : { id, annotation: source, element: target, waypoints: [...waypoints].reverse() };
  });
};

const checkIds = (parts: ReadParts, drawing: ReadDrawing): void => {
  const shapes = [...parts.nodes, ...parts.annotations, ...parts.lanes, ...parts.participants];
  const edges = [...parts.flows, ...parts.associations];
  const ids = new Set([...shapes, ...edges].map(({ id }) => id));
  if (ids.size !== shapes.length + edges.length) throw new Refused("broken_diagram");
  if (drawing.shapes.size !== shapes.length || drawing.edges.size !== edges.length) {
    throw new Refused("broken_diagram");
  }
};

const pick = ({ bounds, label }: ReadShape): Pick<ReadShape, "bounds" | "label"> => ({ bounds, label });

export const assembleModel = (parts: ReadParts, drawing: ReadDrawing): BpmnModel => {
  const model: BpmnModel = {
    nodes: parts.nodes.map((node) => ({ ...node, ...pick(drawn(drawing.shapes, node.id)) })),
    flows: parts.flows.map((flow) => ({ ...flow, ...edgeOf(drawing, flow.id) })),
    participants: participantsOf(parts, drawing),
    annotations: parts.annotations.map((note) => ({
      ...note,
      bounds: drawn(drawing.shapes, note.id).bounds,
    })),
    associations: associationsOf(parts, drawing),
  };
  checkIds(parts, drawing);
  return model;
};
