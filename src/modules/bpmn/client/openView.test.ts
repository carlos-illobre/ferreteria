// RF-PN-05, RF-PN-16: a drawing opens fitted whole, unless that leaves it smaller than the readable scale the host
// asks for (a phone): then at that scale, from its left edge, with the first start event in sight.
import { describe, expect, it } from "vitest";
import type { BpmnModel } from "../shared/types";
import { pooledProcess } from "./editorFixtures";
import { openView } from "./openView";
import { viewport } from "./viewport";

const short = { width: 300, height: 200 };

// pooledProcess with its start event's middle at height y.
const startAt = (y: number): BpmnModel => {
  const model = pooledProcess();
  return {
    ...model,
    nodes: model.nodes.map((node) =>
      node.kind === "start" ? { ...node, bounds: { ...node.bounds, y: y - node.bounds.height / 2 } } : node,
    ),
  };
};

describe("openView (RF-PN-16)", () => {
  it("without a readable scale, or when fitted it is already readable, opens fitted whole", () => {
    const model = pooledProcess();
    expect(openView(model, short)).toEqual(viewport.fit(model, short));
    expect(openView(model, { width: 1000, height: 600 }, 0.8)).toEqual(
      viewport.fit(model, { width: 1000, height: 600 }),
    );
  });

  it("too small fitted: at the readable scale, from the left edge; centred when the height fits", () => {
    expect(openView(pooledProcess(), { width: 300, height: 600 }, 0.8)).toEqual({
      x: 24,
      y: 180,
      scale: 0.8,
    });
  });

  it("never above the real size", () => {
    expect(openView(pooledProcess(), { width: 300, height: 600 }, 1.5).scale).toBe(1);
  });

  it("taller than the screen: the start in the middle", () => {
    expect(openView(startAt(100), short, 0.8)).toEqual({ x: 24, y: 20, scale: 0.8 });
  });

  it("without empty room above or below the drawing", () => {
    expect(openView(startAt(30), short, 0.8).y).toBe(24);
    expect(openView(startAt(270), short, 0.8).y).toBeCloseTo(-64);
  });

  it("with two start events, the leftmost one", () => {
    const model = startAt(100);
    const late = {
      id: "Late",
      kind: "start" as const,
      name: "",
      label: null,
      bounds: { x: 500, y: 252, width: 36, height: 36 },
    };
    expect(openView({ ...model, nodes: [late, ...model.nodes] }, short, 0.8).y).toBe(20);
  });

  it("without a start event, the middle of the drawing", () => {
    const model = pooledProcess();
    const noStart = { ...model, nodes: model.nodes.filter(({ kind }) => kind !== "start") };
    expect(openView(noStart, short, 0.8).y).toBeCloseTo(-20);
  });

  it("nothing drawn: as fitted", () => {
    const empty = {
      ...pooledProcess(),
      nodes: [],
      flows: [],
      annotations: [],
      associations: [],
      participants: [],
    };
    expect(openView(empty, short, 0.8)).toEqual(viewport.fit(empty, short));
  });
});
