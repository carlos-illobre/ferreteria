// ADR-0051 §3 (choosing with the mouse or a finger, RF-PN-05): what is under a point, the shape drawn on top first,
// by its real outline (circle, diamond, box), then lines, lanes and the participant.
import { describe, expect, it } from "vitest";
import { testNode } from "../shared/modelFixtures";
import type { BpmnModel } from "../shared/types";
import { pooledProcess, simpleProcess } from "./editorFixtures";
import { hitTest } from "./hitTest";

const withMore = (): BpmnModel => {
  const model = simpleProcess();
  const gateway = testNode("Choice", "exclusive", { x: 600, y: 100 });
  const join = testNode("Join", "parallel", { x: 600, y: 300 });
  const end = model.nodes.map((node) =>
    node.id === "End" ? { ...node, label: { x: 380, y: 125, width: 40, height: 14 } } : node,
  );
  const cover = { id: "Cover", text: "", bounds: { x: 280, y: 60, width: 60, height: 30 } };
  const dot = {
    id: "Dot",
    source: "Start",
    target: "End",
    name: "",
    waypoints: [
      { x: 700, y: 300 },
      { x: 700, y: 300 },
    ],
    label: null,
  };
  return {
    ...model,
    nodes: [...end, gateway, join],
    flows: [...model.flows, dot],
    annotations: [...model.annotations, cover],
  };
};

describe("hitTest", () => {
  it.each([
    { what: "a task", point: { x: 250, y: 100 }, id: "Task" },
    { what: "an event", point: { x: 100, y: 100 }, id: "Start" },
    { what: "the corner of an event's box, off its circle", point: { x: 84, y: 84 }, id: null },
    { what: "a gateway", point: { x: 600, y: 80 }, id: "Choice" },
    { what: "the corner of a gateway's box, off its diamond", point: { x: 578, y: 78 }, id: null },
    { what: "an event's name", point: { x: 410, y: 130 }, id: "End" },
    { what: "an end event", point: { x: 410, y: 95 }, id: "End" },
    { what: "a parallel gateway", point: { x: 620, y: 300 }, id: "Join" },
    { what: "an annotation over a task", point: { x: 290, y: 70 }, id: "Cover" },
    { what: "a sequence flow, near enough", point: { x: 160, y: 103 }, id: "Flow_a" },
    { what: "beside a sequence flow", point: { x: 160, y: 110 }, id: null },
    { what: "an association", point: { x: 251, y: 170 }, id: "Link" },
    { what: "a shape over the end of a line", point: { x: 250, y: 140 }, id: "Task" },
    { what: "a line of a single point", point: { x: 702, y: 300 }, id: "Dot" },
    { what: "the empty background", point: { x: 900, y: 900 }, id: null },
  ])("finds $what", ({ point, id }) => {
    expect(hitTest(withMore(), point)).toBe(id);
  });

  it("reaches farther with a wider tolerance, as for a finger", () => {
    expect(hitTest(simpleProcess(), { x: 160, y: 110 }, { shape: 12, line: 12 })).toBe("Flow_a");
    expect(hitTest(simpleProcess(), { x: 84, y: 84 }, { shape: 12, line: 12 })).toBe("Start");
  });

  it.each([
    { what: "a lane", point: { x: 500, y: 250 }, id: "Lane_b" },
    { what: "the participant's name band", point: { x: 10, y: 100 }, id: "Pool" },
    { what: "outside the participant", point: { x: 700, y: 100 }, id: null },
  ])("finds $what", ({ point, id }) => {
    expect(hitTest(pooledProcess(), point)).toBe(id);
  });
});
