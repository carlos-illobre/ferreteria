// RF-PN-18: Tab walks the process from its start events, breadth first, with branches and flows that go back; then
// what no start reaches, the flows, the notes and their links, the participant and its lanes.
import { describe, expect, it } from "vitest";
import { testFlow, testModel, testNode } from "../shared/modelFixtures";
import { pooledProcess, simpleProcess } from "./editorFixtures";
import { tabOrder } from "./tabOrder";

const nodesOf = (order: string[]): string[] => order.filter((id) => !/^(Flow|Note|Link|Pool|Lane)/.test(id));

describe("tabOrder (RF-PN-18)", () => {
  it("goes from the start along the process, then the flows, the note, its link, the participant and its lanes", () => {
    expect(tabOrder(pooledProcess())).toEqual([
      "Start",
      "Task",
      "End",
      "Store",
      "Flow_a",
      "Flow_b",
      "Flow_c",
      "Note",
      "Link",
      "Pool",
      "Lane_a",
      "Lane_b",
    ]);
  });

  it("walks a branch breadth first, its targets from the top down, and each node once when a flow goes back", () => {
    const start = testNode("Start", "start", { x: 0, y: 100 });
    const gate = testNode("Gate", "exclusive", { x: 100, y: 100 });
    const low = testNode("Low", "task", { x: 250, y: 250 });
    const high = testNode("High", "task", { x: 250, y: 0 });
    const after = testNode("After", "task", { x: 400, y: 0 });
    const end = testNode("End", "end", { x: 550, y: 100 });
    const model = testModel(
      [end, low, after, gate, high, start],
      [
        testFlow("Flow_1", start, gate),
        testFlow("Flow_2", gate, low),
        testFlow("Flow_3", gate, high),
        testFlow("Flow_4", high, after),
        testFlow("Flow_5", low, end),
        testFlow("Flow_6", after, gate),
        testFlow("Flow_7", after, end),
      ],
    );
    expect(nodesOf(tabOrder(model))).toEqual(["Start", "Gate", "High", "Low", "After", "End"]);
    expect(tabOrder(model).slice(6)).toEqual([
      "Flow_1",
      "Flow_3",
      "Flow_2",
      "Flow_4",
      "Flow_5",
      "Flow_6",
      "Flow_7",
    ]);
  });

  it("takes a branch's targets at the same height from the left", () => {
    const gate = testNode("Gate", "parallel", { x: 0, y: 100 });
    const right = testNode("Right", "task", { x: 300, y: 100 });
    const left = testNode("Left", "task", { x: 150, y: 100 });
    const model = testModel(
      [gate, right, left],
      [testFlow("Flow_1", gate, right), testFlow("Flow_2", gate, left)],
    );
    expect(nodesOf(tabOrder(model))).toEqual(["Gate", "Left", "Right"]);
  });

  it("starts from every start event at once, from the left", () => {
    const right = testNode("Right", "start", { x: 300, y: 0 });
    const left = testNode("Left", "start", { x: 0, y: 100 });
    const a = testNode("A", "task", { x: 150, y: 100 });
    const b = testNode("B", "task", { x: 450, y: 0 });
    const c = testNode("C", "end", { x: 600, y: 100 });
    const model = testModel(
      [c, b, a, right, left],
      [testFlow("Flow_1", left, a), testFlow("Flow_2", right, b), testFlow("Flow_3", a, c)],
    );
    expect(nodesOf(tabOrder(model))).toEqual(["Left", "Right", "A", "B", "C"]);
  });

  it("walks what no start reaches from the leftmost, each with what follows it", () => {
    const start = testNode("Start", "start", { x: 0, y: 0 });
    const loose = testNode("Loose", "task", { x: 400, y: 200 });
    const first = testNode("First", "task", { x: 200, y: 200 });
    const second = testNode("Second", "end", { x: 600, y: 200 });
    const model = testModel([second, loose, start, first], [testFlow("Flow_1", first, second)]);
    expect(nodesOf(tabOrder(model))).toEqual(["Start", "First", "Second", "Loose"]);
  });

  it("puts the notes from the left, each link after its note", () => {
    const model = simpleProcess();
    const left = { id: "Note_left", text: "", bounds: { x: 0, y: 300, width: 100, height: 40 } };
    const link = {
      ...model.associations[0],
      id: "Link_left",
      annotation: "Note_left",
    } as (typeof model.associations)[0];
    const both = {
      ...model,
      annotations: [...model.annotations, left],
      associations: [...model.associations, link],
    };
    expect(tabOrder(both).slice(5)).toEqual(["Note_left", "Note", "Link_left", "Link"]);
  });

  it("is empty for an empty drawing", () => {
    expect(tabOrder(testModel([]))).toEqual([]);
  });
});
