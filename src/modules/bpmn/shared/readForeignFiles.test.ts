// Reading files of other programs (RF-PN-11, RF-PN-19, ADR-0051 §2): a Camunda Modeler export, bytes with or without
// a byte order mark, ids the module cannot keep, comments and line breaks.
import { describe, expect, it } from "vitest";
import { defaultBpmnLimits } from "./bpmnLimits";
import { goodFiles } from "./fileFixtures";
import { readBpmn } from "./readBpmn";
import type { BpmnRead } from "./types";
import { writeBpmn } from "./writeBpmn";

const read = (source: string | Uint8Array): BpmnRead => {
  const result = readBpmn(source, defaultBpmnLimits);
  if ("code" in result) throw new Error(result.message);
  return result;
};
const file = (name: string): string => goodFiles[name] ?? "";

describe("readBpmn with a file of another program", () => {
  const { model, notices } = read(file("camunda-export.bpmn"));

  it("RF-PN-11: tasks of another type become tasks, with their notice and how many", () => {
    expect(model.nodes.filter(({ kind }) => kind === "task").map(({ name }) => name)).toEqual([
      "Contar las cajas",
      "Sumar al stock",
      "Reclamar al proveedor",
    ]);
    expect(notices).toContainEqual({ code: "tasks_converted", count: 3 });
  });

  it("RF-PN-11: extensions, colours, documentation and conditions go, with their notice", () => {
    expect(notices).toContainEqual({ code: "foreign_data_removed" });
    const written = writeBpmn(model, "Pruebas");
    expect(written).not.toMatch(/camunda|bioc|color:|documentation|conditionExpression|xsi|Font|\$\{/);
  });

  it("RF-PN-11: the bent flows keep their points", () => {
    expect(model.flows.find(({ id }) => id === "Flow_0x6")?.waypoints).toEqual([
      { x: 630, y: 290 },
      { x: 661, y: 290 },
      { x: 661, y: 177 },
      { x: 692, y: 177 },
    ]);
  });

  it("RF-PN-11: a label without bounds is drawn inside its shape", () => {
    expect(model.nodes.find(({ id }) => id === "Activity_contar")?.label).toBeNull();
  });
});

describe("readBpmn with what other programs may write", () => {
  const task = file("task.bpmn");

  it("RF-PN-19: the same file as UTF-8 bytes, with or without a byte order mark, reads the same", () => {
    const bytes = new TextEncoder().encode(task);
    expect(read(bytes)).toEqual(read(task));
    expect(read(new Uint8Array([0xef, 0xbb, 0xbf, ...bytes]))).toEqual(read(task));
    expect(read(`\uFEFF${task}`)).toEqual(read(task));
  });

  it("ADR-0051 §2: an id that is not a valid name, or that the writer uses, is replaced with its references", () => {
    const renamed = task
      .replaceAll('"Activity_cobrar"', '"1 cobrar"')
      .replaceAll(">Flow_1<", ">Process_1<")
      .replaceAll('"Flow_1"', '"Process_1"')
      .replaceAll('"Event_fin"', '"Event_fin_di"');
    const { model } = read(renamed);
    expect(model.nodes.map(({ id }) => id)).toEqual(["StartEvent_1", "Element_1", "Element_2"]);
    expect(model.flows.map(({ id, source, target }) => [id, source, target])).toEqual([
      ["Element_3", "StartEvent_1", "Element_1"],
      ["Flow_2", "Element_1", "Element_2"],
    ]);
  });

  it("ADR-0051 §2: a new id skips those the file already has", () => {
    const renamed = task.replaceAll('"Activity_cobrar"', '"Element_1"').replaceAll('"Event_fin"', '"-fin"');
    expect(read(renamed).model.nodes.map(({ id }) => id)).toEqual(["StartEvent_1", "Element_1", "Element_2"]);
  });

  it("ADR-0051 §2: comments, blanks and line breaks inside names read as written", () => {
    const commented = task
      .replace('name="Cobrar"', 'name="Cobrar&#10;en caja"')
      .replace("<bpmn:process", "<!-- nota --><bpmn:process");
    expect(read(commented).model.nodes[1]?.name).toBe("Cobrar\nen caja");
  });
});
