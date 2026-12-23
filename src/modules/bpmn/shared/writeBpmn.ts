// Writes a model as a BPMN 2.0 file with its drawing (RF-PN-10, RF-PN-20, ADR-0051 §2): the only writer, and what
// is ever stored. The same model always gives the same text, with only the MODEL, BPMNDI, DC and DI namespaces, which
// Camunda Modeler, bpmn.io and other BPMN 2.0 programs open. exporter: the host's name, as the file records it.
import { bpmnNamespaces } from "./bpmnNamespaces";
import type { BpmnModel } from "./types";
import { writeDrawing } from "./writeDrawing";
import { writeProcess } from "./writeProcess";
import { writtenIds } from "./writtenIds";
import { xmlElement } from "./xmlElement";

export const writeBpmn = (model: BpmnModel, exporter: string): string => {
  const { bpmn, bpmndi, dc, di } = bpmnNamespaces;
  const definitions = xmlElement(
    "bpmn:definitions",
    {
      "xmlns:bpmn": bpmn,
      "xmlns:bpmndi": bpmndi,
      "xmlns:dc": dc,
      "xmlns:di": di,
      id: writtenIds.definitions,
      targetNamespace: "urn:bpmn-module:diagrams",
      exporter,
    },
    [...writeProcess(model), ...writeDrawing(model)],
  );
  return ['<?xml version="1.0" encoding="UTF-8"?>', ...definitions, ""].join("\n");
};
