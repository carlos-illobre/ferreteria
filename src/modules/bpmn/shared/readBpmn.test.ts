// Reading good files (RF-PN-03, RF-PN-11, RF-PN-20, ADR-0051 §2): each one gives its model, and writing that model
// and reading it again gives the same model; tasks of another type and data of other programs come with notices.
import { describe, expect, it } from "vitest";
import { defaultBpmnLimits } from "./bpmnLimits";
import { goodFiles } from "./fileFixtures";
import { readBpmn } from "./readBpmn";
import type { BpmnModel, BpmnRead } from "./types";
import { writeBpmn } from "./writeBpmn";

const read = (source: string | Uint8Array): BpmnRead => {
  const result = readBpmn(source, defaultBpmnLimits);
  if ("code" in result) throw new Error(result.message);
  return result;
};
const file = (name: string): string => goodFiles[name] ?? "";
const modelOf = (name: string): BpmnModel => read(file(name)).model;

describe("readBpmn with the good files", () => {
  it("ADR-0051 §6: there is a good file for each element of RF-PN-03 and one from another program", () => {
    expect(Object.keys(goodFiles).sort()).toEqual([
      "camunda-export.bpmn",
      "end-event.bpmn",
      "exclusive-gateway.bpmn",
      "parallel-gateway.bpmn",
      "participant-lanes.bpmn",
      "script-in-name.bpmn",
      "start-event.bpmn",
      "task.bpmn",
      "text-annotation.bpmn",
    ]);
  });

  it.each(Object.keys(goodFiles))("RF-PN-03, RF-PN-20: %s reads back the same after writeBpmn", (name) => {
    const { model } = read(file(name));
    const written = writeBpmn(model, "Pruebas");
    expect(read(written)).toEqual({ model, notices: [] });
    expect(writeBpmn(read(written).model, "Pruebas")).toBe(written);
  });

  it("RF-PN-03: a task between a start and an end, with every bound and point of the file", () => {
    const { nodes, flows, participants, annotations, associations } = modelOf("task.bpmn");
    expect(nodes).toEqual([
      {
        id: "StartEvent_1",
        kind: "start",
        name: "",
        bounds: { x: 152, y: 102, width: 36, height: 36 },
        label: null,
      },
      {
        id: "Activity_cobrar",
        kind: "task",
        name: "Cobrar",
        bounds: { x: 240, y: 80, width: 100, height: 80 },
        label: null,
      },
      {
        id: "Event_fin",
        kind: "end",
        name: "",
        bounds: { x: 392, y: 102, width: 36, height: 36 },
        label: null,
      },
    ]);
    expect(flows.map(({ id, source, target, name, label }) => [id, source, target, name, label])).toEqual([
      ["Flow_1", "StartEvent_1", "Activity_cobrar", "", null],
      ["Flow_2", "Activity_cobrar", "Event_fin", "", null],
    ]);
    expect(flows[1]?.waypoints).toEqual([
      { x: 340, y: 120 },
      { x: 392, y: 120 },
    ]);
    expect([participants, annotations, associations]).toEqual([[], [], []]);
  });

  it("RF-PN-03: events and gateways keep their names and where they are written; flows keep «Sí» and «No»", () => {
    const start = modelOf("start-event.bpmn").nodes[0];
    expect(start).toMatchObject({
      name: "Llega un cliente",
      label: { x: 129, y: 145, width: 82, height: 14 },
    });
    const { nodes, flows } = modelOf("exclusive-gateway.bpmn");
    expect(nodes.map(({ kind, name }) => [kind, name])).toEqual([
      ["start", ""],
      ["exclusive", "¿Hay stock?"],
      ["end", "Vendido"],
      ["end", "Sin stock"],
    ]);
    expect(flows.map(({ name }) => name)).toEqual(["", "Sí", "No"]);
    expect(flows[2]?.waypoints).toHaveLength(3);
    expect(flows[2]?.label).toEqual({ x: 278, y: 185, width: 15, height: 14 });
  });

  it("RF-PN-03: a file with the BPMN namespace as default and other prefixes reads the same", () => {
    const { nodes, flows } = modelOf("parallel-gateway.bpmn");
    expect(nodes.map(({ id, kind }) => `${id}:${kind}`)).toEqual([
      "inicio:start",
      "abrir:parallel",
      "cobrar:task",
      "armar:task",
      "juntar:parallel",
      "fin:end",
    ]);
    expect(flows).toHaveLength(6);
  });

  it("RF-PN-03: a participant with its lanes in order from the top, each with its height", () => {
    const [participant] = modelOf("participant-lanes.bpmn").participants;
    expect(participant).toEqual({
      id: "Participant_local",
      name: "Ferretería",
      bounds: { x: 120, y: 60, width: 600, height: 250 },
      lanes: [
        { id: "Lane_mostrador", name: "Mostrador", height: 125 },
        { id: "Lane_deposito", name: "Depósito", height: 125 },
      ],
    });
  });

  it("RF-PN-03: an annotation keeps its lines; an association runs from the element to it, either way in the file", () => {
    const { annotations, associations } = modelOf("text-annotation.bpmn");
    expect(annotations[0]?.text).toBe("Con tarjeta, pedir el documento.\nCon efectivo, contar dos veces.");
    expect(associations).toEqual([
      {
        id: "Association_1",
        annotation: "TextAnnotation_efectivo",
        element: "Activity_cobrar",
        waypoints: [
          { x: 250, y: 160 },
          { x: 320, y: 115 },
        ],
      },
      {
        id: "Association_2",
        annotation: "TextAnnotation_efectivo",
        element: "Activity_cobrar",
        waypoints: [
          { x: 260, y: 200 },
          { x: 400, y: 115 },
        ],
      },
    ]);
  });

  it("RF-PN-19: a script or HTML in a name stays as text, and is written escaped", () => {
    const { model } = read(file("script-in-name.bpmn"));
    expect(model.nodes.map(({ name }) => name)).toEqual([
      "<script>alert(1)</script>",
      '<b onclick="x()">Cobrar</b> & envolver',
    ]);
    expect(model.annotations[0]?.text).toBe("<img src=x onerror=alert(1)>");
    const written = writeBpmn(model, "Pruebas");
    expect(written).not.toMatch(/<script|<b |<img/);
    expect(written).toContain('name="&lt;script&gt;alert(1)&lt;/script&gt;"');
  });
});
