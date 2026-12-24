// How long the server checks a diagram (RF-PN-21, RNF-20 `bpmn.checkMs`, ADR-0051 §10): readBpmn (with
// checkModel) and writeBpmn of a file of about 512 KB with 968 elements (near the two limits) must take under
// 200 ms, past which the design goes back to the owner. Measured here, not fixed: the CPU time, which other load on
// the machine barely changes, of the fastest of three runs after a warm-up one.
import { describe, expect, it } from "vitest";
import { defaultBpmnLimits } from "./bpmnLimits";
import { longProcess, testNode } from "./modelFixtures";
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

// S6 SRV-1: a participant with many lanes of height 1 and every task in the last one: each lane looked at every node.
const manyLanes = (lanes: number, tasks: number): BpmnModel => ({
  ...longProcess(0),
  nodes: Array.from({ length: tasks }, (_, n) => testNode(`Task_${n}`, "task", { x: 100, y: lanes - 1 })),
  flows: [],
  annotations: [],
  associations: [],
  participants: [
    {
      id: "Pool",
      name: "",
      bounds: { x: 0, y: -40, width: 400, height: lanes + 80 },
      lanes: Array.from({ length: lanes }, (_, n) => ({ id: `Lane_${n}`, name: "", height: 1 })),
    },
  ],
});

describe("S6 SRV-1: many lanes", () => {
  it("S6 SRV-1 RF-PN-21: the lanes and the flows are written in one pass: 400 lanes and 400 tasks in under 50 ms", () => {
    const model = manyLanes(400, 400);
    expect(fastest(() => writeBpmn(model, "Pruebas"))).toBeLessThan(50);
  });

  it("S6 SRV-1 RF-PN-13: a file with more lanes than allowed is refused, fast", () => {
    const xml = writeBpmn(manyLanes(660, 338), "Pruebas");
    let result: ReturnType<typeof readBpmn> | null = null;
    const ms = fastest(() => (result = readBpmn(xml, defaultBpmnLimits)));
    expect(result).toMatchObject({ code: "too_many_lanes", limit: 50 });
    expect(ms).toBeLessThan(200);
  });
});
