// The drawing part of the file writeBpmn writes (BPMN DI, ADR-0051 §2): one shape per participant, lane, node and
// annotation, then one edge per flow and association, each with its bounds or waypoints and its label.
import { laneBounds } from "./laneBounds";
import type { BpmnModel, Bounds, Point } from "./types";
import { writtenIds } from "./writtenIds";
import { xmlElement } from "./xmlElement";

type DrawingAttributes = Record<string, string>;

const boundsOf = ({ x, y, width, height }: Bounds): string[] =>
  xmlElement("dc:Bounds", { x, y, width, height });
const labelOf = (label: Bounds | null): string[] =>
  label ? xmlElement("bpmndi:BPMNLabel", {}, boundsOf(label)) : [];
const drawingId = (id: string): string => id + writtenIds.drawingSuffix;

interface ShapeProps {
  id: string;
  bounds: Bounds;
  extra?: DrawingAttributes;
  label?: Bounds | null;
}

const shape = ({ id, bounds, extra = {}, label = null }: ShapeProps): string[] =>
  xmlElement("bpmndi:BPMNShape", { id: drawingId(id), bpmnElement: id, ...extra }, [
    ...boundsOf(bounds),
    ...labelOf(label),
  ]);

const edge = (id: string, waypoints: Point[], label: Bounds | null) =>
  xmlElement("bpmndi:BPMNEdge", { id: drawingId(id), bpmnElement: id }, [
    ...waypoints.flatMap(({ x, y }) => xmlElement("di:waypoint", { x, y })),
    ...labelOf(label),
  ]);

const horizontal = { isHorizontal: "true" };

const shapes = (model: BpmnModel): string[] => [
  ...model.participants.flatMap((participant) => [
    ...shape({ id: participant.id, bounds: participant.bounds, extra: horizontal }),
    ...laneBounds(participant).flatMap(({ id, bounds }) => shape({ id, bounds, extra: horizontal })),
  ]),
  ...model.nodes.flatMap(({ id, kind, bounds, label }) =>
    shape({ id, bounds, extra: kind === "exclusive" ? { isMarkerVisible: "true" } : {}, label }),
  ),
  ...model.annotations.flatMap(({ id, bounds }) => shape({ id, bounds })),
];

export const writeDrawing = (model: BpmnModel): string[] =>
  xmlElement("bpmndi:BPMNDiagram", { id: writtenIds.diagram }, [
    ...xmlElement(
      "bpmndi:BPMNPlane",
      {
        id: writtenIds.plane,
        bpmnElement: model.participants.length ? writtenIds.collaboration : writtenIds.process,
      },
      [
        ...shapes(model),
        ...model.flows.flatMap(({ id, waypoints, label }) => edge(id, waypoints, label)),
        ...model.associations.flatMap(({ id, waypoints }) => edge(id, waypoints, null)),
      ],
    ),
  ]);
