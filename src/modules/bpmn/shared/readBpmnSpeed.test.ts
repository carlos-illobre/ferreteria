// How long the server checks a diagram (RF-PN-21, RNF-20 `bpmn.checkMs`, ADR-0051 §10): readBpmn (with
// checkModel) and writeBpmn of a file of about 512 KB with 968 elements (near the two limits) must take under
// 200 ms, past which the design goes back to the owner. Measured here, not fixed: the CPU time, which other load on
// the machine barely changes, of the fastest of three runs after a warm-up one.
import { describe, expect, it } from "vitest";
import { defaultBpmnLimits } from "./bpmnLimits";
import { longProcess } from "./modelFixtures";
import { readBpmn } from "./readBpmn";
import type { BpmnModel } from "./types";
import { writeBpmn } from "./writeBpmn";

// 300 tasks with long names and 180 long notes, each joined to a task: 968 elements, near the size limit.
const fullModel = (): BpmnModel => {
  const model = longProcess(300);
  const nodes = model.nodes.map((node) => ({ ...node, name: node.name.padEnd(200, " y revisar otra vez") }));
  const notes = Array.from({ length: 180 }, (_, n) => ({
    id: `Note_${n}`,
    text: `Nota ${n}: `.padEnd(1000, "anotar lo que falte y avisar al encargado. "),
    bounds: { x: 200 + n * 150, y: 500, width: 140, height: 60 },
  }));
  const links = notes.map(({ id, bounds }, n) => ({
    id: `${id}_link`,
    annotation: id,
    element: `Task_${n}`,
    waypoints: [
      { x: bounds.x, y: 340 },
      { x: bounds.x, y: bounds.y },
    ],
  }));
  return {
    ...model,
    nodes,
    annotations: [...model.annotations, ...notes],
    associations: [...model.associations, ...links],
  };
};

const fastest = (run: () => void): number => {
  run();
  const times = [0, 1, 2].map(() => {
    const began = process.cpuUsage();
    run();
    const { user, system } = process.cpuUsage(began);
    return (user + system) / 1000;
  });
  return Math.min(...times);
};

describe("readBpmn and writeBpmn speed", () => {
  it("RF-PN-21: a file of the size limit is read, checked and written again in under 200 ms", () => {
    const xml = writeBpmn(fullModel(), "Pruebas");
    const bytes = new TextEncoder().encode(xml);
    expect(bytes.length).toBeGreaterThan(400 * 1024);
    expect(bytes.length).toBeLessThanOrEqual(defaultBpmnLimits.maxBytes);
    const ms = fastest(() => {
      const result = readBpmn(bytes, defaultBpmnLimits);
      if ("code" in result) throw new Error(result.message);
      writeBpmn(result.model, "Pruebas");
    });
    expect(ms).toBeLessThan(200);
  });
});
