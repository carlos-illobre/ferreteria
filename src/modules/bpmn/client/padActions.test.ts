// RF-PN-05, RF-PN-16, CU-22: the buttons beside the chosen element are only those that do something there.
import { describe, expect, it } from "vitest";
import { testFlow, testModel, testNode } from "../shared/modelFixtures";
import { pooledProcess } from "./editorFixtures";
import { padActions } from "./padActions";

const model = pooledProcess();

describe("padActions (RF-PN-16)", () => {
  it.each([
    { id: "Start", actions: ["task", "exclusive", "end", "connect", "rename", "remove"] },
    { id: "Task", actions: ["task", "exclusive", "end", "connect", "rename", "remove"] },
    { id: "End", actions: ["connect", "rename", "remove"] },
    { id: "Note", actions: ["connect", "rename", "remove"] },
    { id: "Flow_a", actions: ["rename", "remove"] },
    { id: "Lane_a", actions: ["rename", "remove"] },
    { id: "Pool", actions: ["rename", "remove"] },
    { id: "Link", actions: ["remove"] },
  ])("for $id", ({ id, actions }) => {
    expect(padActions(model, [id])).toEqual(actions);
  });

  it("changes an event to its similar kind only when the standard allows it (CU-22)", () => {
    // Start has a flow leaving it and End one reaching it: changed, each would break the standard.
    expect(padActions(model, ["Start"])).not.toContain("changeKind");
    expect(padActions(model, ["End"])).not.toContain("changeKind");
    expect(padActions(testModel([testNode("E", "end", { x: 0, y: 0 })]), ["E"])).toContain("changeKind");
  });

  it("offers a gateway its similar kind", () => {
    const gateway = testNode("G", "exclusive", { x: 0, y: 0 });
    expect(padActions(testModel([gateway]), ["G"])).toContain("changeKind");
    const task = testNode("T", "task", { x: 100, y: 0 });
    expect(padActions(testModel([gateway, task], [testFlow("F", gateway, task)]), ["G"])).toContain(
      "changeKind",
    );
  });

  it("only deletes with several chosen, and has nothing with none", () => {
    expect(padActions(model, ["Task", "Store"])).toEqual(["remove"]);
    expect(padActions(model, [])).toEqual([]);
  });
});
