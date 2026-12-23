// RF-PN-05, CU-22 step 3: adding an element where it goes, with its standard size and a new id; inside a
// participant it stays in a lane, the participant growing to hold it (ADR-0051 §3).
import { describe, expect, it } from "vitest";
import { emptyModel } from "../shared/emptyModel";
import type { BpmnModel, NodeKind } from "../shared/types";
import { addNode } from "./addNode";
import { expectValid, pooledProcess, simpleProcess } from "./editorFixtures";
import { laneOps } from "./laneOps";

const poolOf = (model: BpmnModel) => model.participants[0]?.bounds;
const laneHeights = (model: BpmnModel) => model.participants[0]?.lanes.map(({ height }) => height);

describe("addNode (RF-PN-05)", () => {
  it.each<{ kind: NodeKind | "annotation"; id: string; width: number; height: number }>([
    { kind: "start", id: "StartEvent_1", width: 36, height: 36 },
    { kind: "end", id: "EndEvent_1", width: 36, height: 36 },
    { kind: "task", id: "Task_1", width: 100, height: 80 },
    { kind: "exclusive", id: "Gateway_1", width: 50, height: 50 },
    { kind: "parallel", id: "Gateway_1", width: 50, height: 50 },
    { kind: "annotation", id: "TextAnnotation_1", width: 100, height: 40 },
  ])("adds a $kind of $width × $height centred where it goes, nameless", ({ kind, id, width, height }) => {
    const model = simpleProcess();
    const added = addNode(model, kind, { x: 600, y: 300 });
    expect(added.id).toBe(id);
    const shape = [...added.model.nodes, ...added.model.annotations].find((each) => each.id === id);
    expect(shape?.bounds).toEqual({ x: 600 - width / 2, y: 300 - height / 2, width, height });
    expect(added.model.nodes.slice(0, 3)).toEqual(model.nodes);
    expect(added.model.flows).toBe(model.flows);
    expectValid(added.model);
  });

  it("gives an id no element has", () => {
    const first = addNode(emptyModel(), "start", { x: 300, y: 100 });
    expect(first.id).toBe("StartEvent_2");
    expect(addNode(first.model, "start", { x: 400, y: 100 }).id).toBe("StartEvent_3");
  });

  it("puts it in the lane that holds its centre (RF-PN-03)", () => {
    const added = addNode(pooledProcess(), "task", { x: 400, y: 240 });
    const node = added.model.nodes.find(({ id }) => id === added.id);
    expect(laneOps.laneAt(added.model, { x: 400, y: 240 })).toBe("Lane_b");
    expect(node?.bounds.y).toBe(200);
    expect(poolOf(added.model)).toEqual({ x: 0, y: 0, width: 600, height: 300 });
    expectValid(added.model);
  });

  it.each([
    {
      where: "right of it",
      centre: { x: 700, y: 75 },
      pool: { x: 0, y: 0, width: 770, height: 300 },
      lanes: [150, 150],
    },
    {
      where: "below it",
      centre: { x: 300, y: 400 },
      pool: { x: 0, y: 0, width: 600, height: 460 },
      lanes: [150, 310],
    },
    {
      where: "above it",
      centre: { x: 300, y: -100 },
      pool: { x: 0, y: -160, width: 600, height: 460 },
      lanes: [310, 150],
    },
    {
      where: "on its name band",
      centre: { x: 20, y: 75 },
      pool: { x: -80, y: 0, width: 680, height: 300 },
      lanes: [150, 150],
    },
  ])("grows the participant to hold a node added $where", ({ centre, pool, lanes }) => {
    const added = addNode(pooledProcess(), "task", centre);
    expect(poolOf(added.model)).toEqual(pool);
    expect(laneHeights(added.model)).toEqual(lanes);
    expectValid(added.model);
  });

  it("grows a participant without lanes", () => {
    const pooled = pooledProcess();
    const model = { ...pooled, participants: pooled.participants.map((pool) => ({ ...pool, lanes: [] })) };
    const added = addNode(model, "task", { x: 300, y: 400 });
    expect(poolOf(added.model)).toEqual({ x: 0, y: 0, width: 600, height: 460 });
    expect(laneHeights(added.model)).toEqual([]);
    expectValid(added.model);
  });

  it("leaves the participant as it is for an annotation", () => {
    const model = pooledProcess();
    expect(addNode(model, "annotation", { x: 900, y: 900 }).model.participants).toBe(model.participants);
  });
});
