// RF-PN-05, «cambiar el tipo entre los parecidos»: start and end events, exclusive and parallel gateways; never into
// a kind whose lines the standard does not allow (CU-22).
import { describe, expect, it } from "vitest";
import { testFlow, testModel, testNode } from "../shared/modelFixtures";
import type { BpmnModel, NodeKind } from "../shared/types";
import { changeKind } from "./changeKind";
import { expectValid } from "./editorFixtures";

const start = testNode("Start", "start", { x: 100, y: 100 });
const choice = testNode("Choice", "exclusive", { x: 250, y: 100 });
const task = testNode("Task", "task", { x: 400, y: 100 });
const end = testNode("End", "end", { x: 550, y: 100 });
const lone = testNode("Lone", "start", { x: 100, y: 300 });
const model: BpmnModel = testModel(
  [start, choice, task, end, lone],
  [testFlow("F1", start, choice), testFlow("F2", choice, task), testFlow("F3", task, end)],
);

describe("changeKind (RF-PN-05)", () => {
  it.each<{ id: string; kind: NodeKind }>([
    { id: "Choice", kind: "parallel" },
    { id: "Lone", kind: "end" },
  ])("changes $id into a $kind, with its place, name and lines", ({ id, kind }) => {
    const changed = changeKind(model, id, kind);
    const node = changed?.nodes.find((each) => each.id === id);
    const before = model.nodes.find((each) => each.id === id);
    expect(node).toEqual({ ...before, kind });
    expect(changed?.flows).toBe(model.flows);
    expect(changed?.nodes.filter((each) => each.id !== id)).toEqual(
      model.nodes.filter((each) => each.id !== id),
    );
    expectValid(changed as BpmnModel);
  });

  it("changes back a parallel gateway into an exclusive one", () => {
    const parallel = changeKind(model, "Choice", "parallel") as BpmnModel;
    expect(changeKind(parallel, "Choice", "exclusive")?.nodes[1]?.kind).toBe("exclusive");
  });

  it.each<{ id: string; kind: NodeKind; why: string }>([
    { id: "Start", kind: "end", why: "a flow leaves it" },
    { id: "End", kind: "start", why: "a flow reaches it" },
    { id: "Task", kind: "exclusive", why: "a task has no similar kind" },
    { id: "Start", kind: "task", why: "an event is not like a task" },
    { id: "Choice", kind: "exclusive", why: "it already is one" },
    { id: "Nobody", kind: "end", why: "the id is none" },
  ])("does not change $id into a $kind: $why", ({ id, kind }) => {
    expect(changeKind(model, id, kind)).toBeNull();
  });
});
