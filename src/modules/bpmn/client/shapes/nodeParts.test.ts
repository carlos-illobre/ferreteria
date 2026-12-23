// RF-PN-02, RF-PN-03, ADR-0051 §3: each node has the standard's shape and size, and its name in its place.
import { describe, expect, it } from "vitest";
import { testNode } from "../../shared/modelFixtures";
import type { BpmnNode } from "../../shared/types";
import { nodeParts } from "./nodeParts";

const named = (node: BpmnNode, name: string, label: BpmnNode["label"] = null): BpmnNode => ({
  ...node,
  name,
  label,
});
const texts = (node: BpmnNode): string[] =>
  nodeParts(node).flatMap(({ text }) => (text === undefined ? [] : [text]));

describe("nodeParts (RF-PN-02)", () => {
  it("draws a start event as a thin circle and an end event as a thick one, ⌀ 36", () => {
    expect(nodeParts(testNode("S", "start", { x: 100, y: 50 }))).toEqual([
      { tag: "circle", part: "bpmnStartEvent", attrs: { cx: 100, cy: 50, r: 18 } },
    ]);
    expect(nodeParts(testNode("E", "end", { x: 100, y: 50 }))[0]?.part).toBe("bpmnEndEvent");
  });

  it("draws a task as a rounded box of 100 × 80", () => {
    expect(nodeParts(testNode("T", "task", { x: 100, y: 50 }))).toEqual([
      { tag: "rect", part: "bpmnTask", attrs: { x: 50, y: 10, width: 100, height: 80, rx: 10 } },
    ]);
  });

  it("draws gateways as a diamond of 50 × 50 with an X (exclusive) or a + (parallel)", () => {
    const [diamond, cross] = nodeParts(testNode("X", "exclusive", { x: 100, y: 100 }));
    expect(diamond).toEqual({
      tag: "path",
      part: "bpmnGateway",
      attrs: { d: "M100,75 L125,100 L100,125 L75,100 Z" },
    });
    expect(cross).toEqual({
      tag: "path",
      part: "bpmnMarker",
      attrs: { d: "M91.5,91.5 L108.5,108.5 M108.5,91.5 L91.5,108.5" },
    });
    const [, plus] = nodeParts(testNode("P", "parallel", { x: 100, y: 100 }));
    expect(plus?.attrs["d"]).toBe("M100,88 L100,112 M88,100 L112,100");
  });

  it("writes a task's name inside it, centred, in the lines that fit, as plain text", () => {
    const task = named(testNode("T", "task", { x: 100, y: 50 }), "Cobrar <b>al</b> cliente");
    const lines = nodeParts(task).filter(({ tag }) => tag === "text");
    expect(lines.map(({ text }) => text)).toEqual(["Cobrar", "<b>al</b>", "cliente"]);
    expect(lines.map(({ attrs }) => [attrs["x"], attrs["y"], attrs["text-anchor"]])).toEqual([
      [100, 36, "middle"],
      [100, 50, "middle"],
      [100, 64, "middle"],
    ]);
    expect(texts(named(task, "palabra ".repeat(40)))).toHaveLength(5);
    expect(texts(named(task, "palabra ".repeat(40))).at(-1)).toMatch(/…$/);
  });

  it("writes an event's or a gateway's name in its label's place, or under it without one", () => {
    const start = testNode("S", "start", { x: 100, y: 100 });
    const under = nodeParts(named(start, "Llega el cliente")).filter(({ tag }) => tag === "text");
    expect(under.map(({ text, attrs }) => [text, attrs["x"], attrs["y"]])).toEqual([
      ["Llega el cliente", 100, 130],
    ]);
    const placed = nodeParts(named(start, "Llega", { x: 200, y: 40, width: 40, height: 14 }));
    expect(placed.at(-1)?.attrs).toMatchObject({ x: 220, y: 47 });
    expect(texts(start)).toEqual([]);
  });
});
