// RF-PN-03, RF-PN-05 («agregar, sacar, renombrar y agrandar carriles»), CU-22 step 4: the first lane creates the
// participant, taking the last out takes it away, and a node belongs to the lane holding its centre.
import { describe, expect, it } from "vitest";
import { testModel } from "../shared/modelFixtures";
import type { BpmnModel } from "../shared/types";
import { expectValid, pooledProcess, simpleProcess } from "./editorFixtures";
import { laneOps } from "./laneOps";
import { rename } from "./rename";

const poolOf = (model: BpmnModel) => model.participants[0];
const heights = (model: BpmnModel) => poolOf(model)?.lanes.map(({ height }) => height);
const nodeY = (model: BpmnModel, id: string) => model.nodes.find((node) => node.id === id)?.bounds.y;

describe("laneOps.add (RF-PN-03)", () => {
  it("creates the participant around the nodes with its first lane, holding them all", () => {
    const model = simpleProcess();
    const added = laneOps.add(model);
    expect(added.id).toBe("Lane_1");
    expect(poolOf(added.model)).toEqual({
      id: "Participant_1",
      name: "",
      bounds: { x: 22, y: 30, width: 426, height: 150 },
      lanes: [{ id: "Lane_1", name: "", height: 150 }],
    });
    expect(added.model.nodes).toBe(model.nodes);
    expectValid(added.model);
  });

  it("creates it in the first place of an empty drawing", () => {
    expect(poolOf(laneOps.add(testModel([])).model)?.bounds).toEqual({
      x: 50,
      y: 50,
      width: 600,
      height: 150,
    });
  });

  it("adds one more lane at the bottom, the participant growing by it", () => {
    const model = pooledProcess();
    const added = laneOps.add(model);
    expect(heights(added.model)).toEqual([150, 150, 150]);
    expect(poolOf(added.model)?.bounds.height).toBe(450);
    expect(added.model.nodes).toBe(model.nodes);
    expectValid(added.model);
  });

  it("gives a participant brought without lanes a first lane of its height", () => {
    const pooled = pooledProcess();
    const model = { ...pooled, participants: pooled.participants.map((pool) => ({ ...pool, lanes: [] })) };
    const added = laneOps.add(model);
    expect(heights(added.model)).toEqual([300]);
    expectValid(added.model);
  });
});

describe("laneOps.remove (RF-PN-03)", () => {
  const three = (): BpmnModel => laneOps.add(pooledProcess()).model;

  it.each([
    { lane: "Lane_a", left: [300, 150], why: "the first gives its place to the one below" },
    { lane: "Lane_b", left: [300, 150], why: "a middle one gives it to the one above" },
    { lane: "Lane_1", left: [150, 300], why: "the last gives it to the one above" },
  ])("takes $lane out: $why, and no node moves", ({ lane, left }) => {
    const model = three();
    const removed = laneOps.remove(model, lane);
    expect(heights(removed)).toEqual(left);
    expect(removed.nodes).toBe(model.nodes);
    expect(poolOf(removed)?.bounds).toEqual(poolOf(model)?.bounds);
    expectValid(removed);
  });

  it("takes the participant away with its last lane", () => {
    const one = laneOps.add(simpleProcess()).model;
    const removed = laneOps.remove(one, "Lane_1");
    expect(removed.participants).toEqual([]);
    expectValid(removed);
  });

  it("gives the same model for a lane that is none", () => {
    const model = pooledProcess();
    expect(laneOps.remove(model, "Nobody")).toBe(model);
  });
});

describe("laneOps.resize (RF-PN-05, «agrandar»)", () => {
  it("grows a lane downwards, moving what is below it and the participant's bottom", () => {
    const model = pooledProcess();
    const resized = laneOps.resize(model, "Lane_a", 250);
    expect(heights(resized)).toEqual([250, 150]);
    expect(poolOf(resized)?.bounds.height).toBe(400);
    expect(nodeY(resized, "Store")).toBe(285);
    expect(resized.annotations[0]?.bounds.y).toBe(280);
    expect(nodeY(resized, "Task")).toBe(60);
    expectValid(resized);
  });

  it("shrinks a lane only down to what holds its nodes", () => {
    const resized = laneOps.resize(pooledProcess(), "Lane_a", 10);
    expect(heights(resized)).toEqual([140, 150]);
    expect(nodeY(resized, "Store")).toBe(175);
    expectValid(resized);
  });

  it("keeps an empty lane at 60 px at least", () => {
    const model = laneOps.add(pooledProcess()).model;
    expect(heights(laneOps.resize(model, "Lane_1", 0))).toEqual([150, 150, 60]);
  });

  it.each([
    { what: "a lane that is none", lane: "Nobody", height: 200 },
    { what: "the same height", lane: "Lane_b", height: 150 },
  ])("gives the same model for $what", ({ lane, height }) => {
    const model = pooledProcess();
    expect(laneOps.resize(model, lane, height)).toBe(model);
  });

  it("gives the same model without a participant", () => {
    const model = simpleProcess();
    expect(laneOps.resize(model, "Lane_a", 200)).toBe(model);
  });
});

describe("laneOps.laneAt and renaming (RF-PN-03)", () => {
  it.each([
    { point: { x: 250, y: 100 }, lane: "Lane_a" },
    { point: { x: 250, y: 225 }, lane: "Lane_b" },
    { point: { x: 250, y: 150 }, lane: "Lane_a" },
    { point: { x: 10, y: 100 }, lane: null },
    { point: { x: 700, y: 100 }, lane: null },
  ])("finds $lane at ($point.x, $point.y)", ({ point, lane }) => {
    expect(laneOps.laneAt(pooledProcess(), point)).toBe(lane);
  });

  it("renames a lane", () => {
    expect(poolOf(rename(pooledProcess(), "Lane_a", "Caja"))?.lanes[0]?.name).toBe("Caja");
  });
});
