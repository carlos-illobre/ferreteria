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

const laneSet = (model: BpmnModel): string[] =>
  model.participants.flatMap((participant) => {
    const places = laneBounds(participant);
    const laneOf = (node: BpmnNode): string | undefined =>
      places.find(({ bounds }) => holdsCentre(bounds, node))?.id;
    const lanes = places.map(({ id, name }) => {
      const refs = model.nodes.filter((node) => laneOf(node) === id);
      return xmlElement(
        "bpmn:lane",
        { id, name },
        refs.flatMap((node) => xmlElement("bpmn:flowNodeRef", {}, node.id)),
      );
    });
    return lanes.length ? xmlElement("bpmn:laneSet", { id: writtenIds.laneSet }, lanes.flat()) : [];
  });

const nodes = (model: BpmnModel): string[] =>
  model.nodes.flatMap(({ id, kind, name }) =>
    xmlElement(nodeElements[kind], { id, name }, [
      ...model.flows
        .filter((flow) => flow.target === id)
        .flatMap((flow) => xmlElement("bpmn:incoming", {}, flow.id)),
      ...model.flows
        .filter((flow) => flow.source === id)
        .flatMap((flow) => xmlElement("bpmn:outgoing", {}, flow.id)),
    ]),
  );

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
