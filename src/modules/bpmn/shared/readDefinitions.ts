// The model part of a file (ADR-0051 §2): the process with its nodes, flows, lanes and annotations, the
// collaboration with its participants, and the drawings. Tasks of another type become tasks, counted (RF-PN-11).
import type { XmlElement } from "./parseXml";
import { type ChildHandlers, readChildren } from "./readChildren";
import type { ReadParts } from "./readParts";
import type { NodeKind } from "./types";

const nodeKinds: Record<string, NodeKind> = {
  "bpmn:startEvent": "start",
  "bpmn:endEvent": "end",
  "bpmn:task": "task",
  "bpmn:exclusiveGateway": "exclusive",
  "bpmn:parallelGateway": "parallel",
};

const otherTasks = ["user", "manual", "service", "script", "send", "receive", "businessRule"].map(
  (type) => `bpmn:${type}Task`,
);

const derived: ChildHandlers = {
  "bpmn:incoming": () => {},
  "bpmn:outgoing": () => {},
  "bpmn:flowNodeRef": () => {},
};

const idOf = (element: XmlElement): string => element.attrs.id ?? "";
const nameOf = (element: XmlElement): string => element.attrs.name ?? "";

const nodeHandlers = (parts: ReadParts): ChildHandlers => {
  const add = (kind: NodeKind) => (element: XmlElement) => {
    parts.nodes.push({ id: idOf(element), kind, name: nameOf(element) });
    readChildren(element, derived, parts);
  };
  const convert = (element: XmlElement): void => {
    parts.converted += 1;
    add("task")(element);
  };
  return {
    ...Object.fromEntries(Object.entries(nodeKinds).map(([name, kind]) => [name, add(kind)])),
    ...Object.fromEntries(otherTasks.map((name) => [name, convert])),
  };
};

const readLane = (lane: XmlElement, parts: ReadParts): void => {
  parts.lanes.push({ id: idOf(lane), name: nameOf(lane) });
  const nested = (childLaneSet: XmlElement): void => {
    parts.hasNestedLanes ||= childLaneSet.children.some(({ name }) => name === "bpmn:lane");
  };
  readChildren(lane, { ...derived, "bpmn:childLaneSet": nested }, parts);
};

// Annotations and associations may sit in the process or in the collaboration.
const artifactHandlers = (parts: ReadParts): ChildHandlers => ({
  "bpmn:textAnnotation": (element) => {
    const annotation = { id: idOf(element), text: "" };
    parts.annotations.push(annotation);
    readChildren(element, { "bpmn:text": ({ text }) => (annotation.text = text) }, parts);
  },
  "bpmn:association": ({ attrs }) =>
    parts.associations.push({
      id: attrs.id ?? "",
      source: attrs.sourceRef ?? "",
      target: attrs.targetRef ?? "",
    }),
});

const processHandlers = (parts: ReadParts): ChildHandlers => ({
  ...nodeHandlers(parts),
  ...artifactHandlers(parts),
  "bpmn:sequenceFlow": (element) => {
    const { sourceRef = "", targetRef = "" } = element.attrs;
    parts.flows.push({ id: idOf(element), source: sourceRef, target: targetRef, name: nameOf(element) });
    readChildren(element, {}, parts);
  },
  "bpmn:laneSet": (laneSet) => readChildren(laneSet, { "bpmn:lane": (lane) => readLane(lane, parts) }, parts),
});

const collaborationHandlers = (parts: ReadParts): ChildHandlers => ({
  ...artifactHandlers(parts),
  "bpmn:participant": (element) => {
    const processRef = element.attrs.processRef ?? "";
    parts.participants.push({ id: idOf(element), name: nameOf(element), processRef });
    readChildren(element, {}, parts);
  },
});

export const readDefinitions = (definitions: XmlElement, parts: ReadParts): void =>
  readChildren(
    definitions,
    {
      "bpmn:process": (process) => {
        parts.processIds.push(idOf(process));
        readChildren(process, processHandlers(parts), parts);
      },
      "bpmn:collaboration": (collaboration) =>
        readChildren(collaboration, collaborationHandlers(parts), parts),
      "bpmndi:BPMNDiagram": (diagram) => parts.diagrams.push(diagram),
    },
    parts,
  );
