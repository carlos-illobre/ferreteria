// RF-PN-05, CU-22 step 3: the next element, added from the chosen one, to its right, clear of the others and
// already connected; never after an end event.
import { describe, expect, it } from "vitest";
import { emptyModel } from "../shared/emptyModel";
import { testNode } from "../shared/modelFixtures";
import type { BpmnModel, BpmnNode, NodeKind, Participant } from "../shared/types";
import { appendNext } from "./appendNext";
import { centreOf } from "./boxGeometry";
import type { EditorChange } from "./editorChange";
import { expectValid, pooledProcess, simpleProcess } from "./editorFixtures";
import { routeFlow } from "./routeFlow";

const lastCentre = (model: BpmnModel | undefined) => {
  const last = model?.nodes.at(-1);
  return last && centreOf(last.bounds);
};

describe("appendNext (RF-PN-05)", () => {
  it.each<{ kind: NodeKind; x: number }>([
    { kind: "task", x: 236 },
    { kind: "exclusive", x: 211 },
    { kind: "parallel", x: 211 },
    { kind: "end", x: 204 },
  ])("adds a $kind 50 px right of the chosen one, at its height, connected", ({ kind, x }) => {
    const model = emptyModel();
    const start = model.nodes[0] as BpmnNode;
    const added = appendNext(model, "StartEvent_1", kind) as EditorChange;
    const next = added.model.nodes.at(-1) as BpmnNode;
    expect(next).toMatchObject({ id: added.id, kind, name: "" });
    expect(centreOf(next.bounds)).toEqual({ x, y: 118 });
    expect(added.model.flows).toEqual([
      {
        id: "Flow_1",
        source: "StartEvent_1",
        target: added.id,
        name: "",
        waypoints: routeFlow(start.bounds, next.bounds),
        label: null,
      },
    ]);
    expect(added.model.nodes[0]).toBe(start);
    expectValid(added.model);
  });

  it("takes the nearest free row below, then above, covering no other node nor annotation", () => {
    const model = simpleProcess();
    const below = appendNext(model, "Task", "task");
    expect(lastCentre(below?.model)).toEqual({ x: 400, y: 230 });
    const blocked = { ...model, nodes: [...model.nodes, testNode("Below", "task", { x: 400, y: 230 })] };
    const above = appendNext(blocked, "Task", "task");
    expect(lastCentre(above?.model)).toEqual({ x: 400, y: -30 });
    expectValid(above?.model as BpmnModel);
  });

  it.each([
    { from: "End", kind: "task" as const, why: "an end event has no next" },
    { from: "Task", kind: "start" as const, why: "nothing reaches a start event" },
    { from: "Note", kind: "task" as const, why: "an annotation is no step" },
    { from: "Nobody", kind: "task" as const, why: "the id is none" },
  ])("adds nothing when $why (CU-22)", ({ from, kind }) => {
    expect(appendNext(simpleProcess(), from, kind)).toBeNull();
  });

  it("grows the participant's last lane when the next one falls below it (RF-PN-03)", () => {
    const added = appendNext(pooledProcess(), "Store", "task") as EditorChange;
    const pool = added.model.participants[0] as Participant;
    expect(lastCentre(added.model)).toEqual({ x: 400, y: 355 });
    expect(pool.bounds.height).toBe(415);
    expect(pool.lanes.map(({ height }) => height)).toEqual([150, 265]);
    expectValid(added.model);
  });
});
