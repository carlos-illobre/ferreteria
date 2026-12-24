// The model part of the file writeBpmn writes (ADR-0051 §2): the collaboration with the participant, if there is
// one, and the process with its lane set (each lane lists the nodes whose centre it holds), its nodes with their
// incoming and outgoing flows, the flows, the annotations and the associations.
import { holdsCentre } from "./holdsCentre";
import { laneBounds } from "./laneBounds";
import type { BpmnModel, BpmnNode } from "./types";
import { writtenIds } from "./writtenIds";
import { xmlElement } from "./xmlElement";

const nodeElements: Record<BpmnNode["kind"], string> = {
  start: "bpmn:startEvent",
  end: "bpmn:endEvent",
  task: "bpmn:task",
  exclusive: "bpmn:exclusiveGateway",
  parallel: "bpmn:parallelGateway",
};

// S6 SRV-1: each node is placed in its lane once (nodes × lanes), and each flow is listed under its ends once, so
// writing stays near-linear however the elements are shared out.
const grouped = <T>(items: readonly T[], keyOf: (item: T) => string | undefined): Map<string, T[]> => {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const key = keyOf(item);
    if (key === undefined) continue;
    const group = groups.get(key);
    if (group) group.push(item);
    else groups.set(key, [item]);
  }
  return groups;
};

const laneSet = (model: BpmnModel): string[] =>
  model.participants.flatMap((participant) => {
    const places = laneBounds(participant);
    const byLane = grouped(model.nodes, (node) => places.find(({ bounds }) => holdsCentre(bounds, node))?.id);
    const lanes = places.map(({ id, name }) =>
      xmlElement(
        "bpmn:lane",
        { id, name },
        (byLane.get(id) ?? []).flatMap((node) => xmlElement("bpmn:flowNodeRef", {}, node.id)),
      ),
    );
    return lanes.length ? xmlElement("bpmn:laneSet", { id: writtenIds.laneSet }, lanes.flat()) : [];
  });

const nodes = (model: BpmnModel): string[] => {
  const into = grouped(model.flows, (flow) => flow.target);
  const outOf = grouped(model.flows, (flow) => flow.source);
  return model.nodes.flatMap(({ id, kind, name }) =>
    xmlElement(nodeElements[kind], { id, name }, [
      ...(into.get(id) ?? []).flatMap((flow) => xmlElement("bpmn:incoming", {}, flow.id)),
      ...(outOf.get(id) ?? []).flatMap((flow) => xmlElement("bpmn:outgoing", {}, flow.id)),
    ]),
  );
};

const process = (model: BpmnModel): string[] =>
  xmlElement("bpmn:process", { id: writtenIds.process, isExecutable: "false" }, [
    ...laneSet(model),
    ...nodes(model),
    ...model.flows.flatMap(({ id, name, source, target }) =>
      xmlElement("bpmn:sequenceFlow", { id, name, sourceRef: source, targetRef: target }),
    ),
    ...model.annotations.flatMap(({ id, text }) =>
      xmlElement("bpmn:textAnnotation", { id }, xmlElement("bpmn:text", {}, text)),
    ),
    ...model.associations.flatMap(({ id, element, annotation }) =>
      xmlElement("bpmn:association", { id, sourceRef: element, targetRef: annotation }),
    ),
  ]);

export const writeProcess = (model: BpmnModel): string[] => [
  ...(model.participants.length
    ? xmlElement(
        "bpmn:collaboration",
        { id: writtenIds.collaboration },
        model.participants.flatMap(({ id, name }) =>
          xmlElement("bpmn:participant", { id, name, processRef: writtenIds.process }),
        ),
      )
    : []),
  ...process(model),
];
