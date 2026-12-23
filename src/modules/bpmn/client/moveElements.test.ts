// RF-PN-05, RF-PN-04, RF-PN-11: moving elements; the flows that touch a moved element are drawn again at right
// angles, and the points brought from a file stay until one of a line's ends moves (ADR-0051 §2 and §3).
import { describe, expect, it } from "vitest";
import type { BpmnFlow, BpmnModel, BpmnNode } from "../shared/types";
import { elementBox } from "./elementBox";
import { expectValid, pooledProcess, simpleProcess } from "./editorFixtures";
import { laneOps } from "./laneOps";
import { moveElements } from "./moveElements";
import { routeAssociation } from "./routeAssociation";
import { routeFlow } from "./routeFlow";

const nodeOf = (model: BpmnModel, id: string) => model.nodes.find((node) => node.id === id) as BpmnNode;
const flowOf = (model: BpmnModel, id: string) => model.flows.find((flow) => flow.id === id) as BpmnFlow;
const boxOf = elementBox;

// simpleProcess with its flows bent by hand, as another program draws them, and the end's name under it.
const imported = (): BpmnModel => {
  const model = simpleProcess();
  const bent = (flow: BpmnFlow): BpmnFlow => {
    const [a, b] = flow.waypoints as [{ x: number; y: number }, { x: number; y: number }];
    return {
      ...flow,
      waypoints: [a, { x: a.x, y: 20 }, { x: b.x, y: 20 }, b],
      label: { x: a.x, y: 0, width: 20, height: 14 },
    };
  };
  const label = { x: 380, y: 125, width: 40, height: 14 };
  return {
    ...model,
    flows: model.flows.map(bent),
    nodes: model.nodes.map((node) => (node.id === "End" ? { ...node, label } : node)),
  };
};

describe("moveElements (RF-PN-05)", () => {
  it("moves a node with its name and draws again the flows that touch it, without their label's place", () => {
    const model = imported();
    const moved = moveElements(model, ["End"], { x: 100, y: 150 });
    expect(nodeOf(moved, "End").bounds).toEqual({ x: 482, y: 232, width: 36, height: 36 });
    expect(nodeOf(moved, "End").label).toEqual({ x: 480, y: 275, width: 40, height: 14 });
    expect(flowOf(moved, "Flow_b")).toMatchObject({
      waypoints: routeFlow(nodeOf(moved, "Task").bounds, nodeOf(moved, "End").bounds),
      label: null,
    });
    expect(moved.nodes[0]).toBe(model.nodes[0]);
    expectValid(moved);
  });

  it("keeps the points brought from a file of a flow whose ends did not move (RF-PN-11)", () => {
    const model = imported();
    const moved = moveElements(model, ["End"], { x: 100, y: 0 });
    expect(flowOf(moved, "Flow_a")).toBe(flowOf(model, "Flow_a"));
  });

  it("carries a flow whose two ends moved, with its points and label", () => {
    const model = imported();
    const moved = moveElements(model, ["Start", "Task"], { x: 0, y: 50 });
    const before = flowOf(model, "Flow_a");
    expect(flowOf(moved, "Flow_a").waypoints).toEqual(before.waypoints.map(({ x, y }) => ({ x, y: y + 50 })));
    expect(flowOf(moved, "Flow_a").label).toEqual({ x: 118, y: 50, width: 20, height: 14 });
    expectValid(moved);
  });

  it.each([
    { what: "its node moves", ids: ["Task"] },
    { what: "its note moves", ids: ["Note"] },
  ])("draws a note's association again, straight, when $what", ({ ids }) => {
    const moved = moveElements(simpleProcess(), ids, { x: 40, y: 30 });
    expect(moved.associations[0]?.waypoints).toEqual(
      routeAssociation(boxOf(moved, "Task"), boxOf(moved, "Note")),
    );
    expectValid(moved);
  });

  it("carries an association whose two ends moved", () => {
    const model = simpleProcess();
    const moved = moveElements(model, ["Task", "Note"], { x: 10, y: 10 });
    expect(moved.associations[0]?.waypoints).toEqual([
      { x: 260, y: 150 },
      { x: 260, y: 210 },
    ]);
  });

  it("draws again a note's association on a flow that was drawn again", () => {
    const base = simpleProcess();
    const model = {
      ...base,
      associations: [{ ...base.associations[0], element: "Flow_b" } as BpmnModel["associations"][0]],
    };
    const moved = moveElements(model, ["End"], { x: 0, y: 200 });
    expect(moved.associations[0]?.waypoints).toEqual(
      routeAssociation(boxOf(moved, "Flow_b"), boxOf(moved, "Note")),
    );
    expectValid(moved);
  });

  it("moves a participant with everything inside it", () => {
    const model = pooledProcess();
    const moved = moveElements(model, ["Pool"], { x: 50, y: 50 });
    expect(moved.participants[0]?.bounds).toEqual({ x: 50, y: 50, width: 600, height: 300 });
    expect(moved.nodes.map(({ bounds }) => bounds.x)).toEqual(model.nodes.map(({ bounds }) => bounds.x + 50));
    expect(moved.annotations[0]?.bounds.y).toBe(230);
    expect(moved.flows.map(({ waypoints }) => waypoints[0]?.y)).toEqual(
      model.flows.map(({ waypoints }) => (waypoints[0]?.y ?? 0) + 50),
    );
    expectValid(moved);
  });

  it("puts a node in the lane of its new centre, and grows the participant if it leaves it (RF-PN-03)", () => {
    const model = pooledProcess();
    const down = moveElements(model, ["End"], { x: 0, y: 150 });
    expect(laneOps.laneAt(down, { x: 400, y: 250 })).toBe("Lane_b");
    expect(down.participants).toBe(model.participants);
    const out = moveElements(model, ["End"], { x: 300, y: 0 });
    expect(out.participants[0]?.bounds.width).toBe(738);
    expectValid(down);
    expectValid(out);
  });

  it.each([
    { what: "nothing moves", ids: ["Task"], by: { x: 0, y: 0 } },
    { what: "nothing movable is chosen", ids: ["Flow_a", "Lane_a", "Nobody"], by: { x: 10, y: 10 } },
  ])("gives the same model when $what", ({ ids, by }) => {
    const model = pooledProcess();
    expect(moveElements(model, ids, by)).toBe(model);
  });
});
