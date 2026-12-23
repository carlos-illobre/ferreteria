// ADR-0051 §3: where the chosen element is, for its buttons and its text box.
import { describe, expect, it } from "vitest";
import { chosenBox } from "./chosenBox";
import { pooledProcess } from "./editorFixtures";
import { rename } from "./rename";

const model = pooledProcess();

describe("chosenBox", () => {
  it.each([
    { id: "Task", box: { x: 200, y: 60, width: 100, height: 80 } },
    { id: "Note", box: { x: 450, y: 180, width: 100, height: 40 } },
    { id: "Pool", box: { x: 0, y: 0, width: 600, height: 300 } },
    { id: "Lane_b", box: { x: 30, y: 150, width: 570, height: 150 } },
    { id: "Flow_a", box: { x: 99, y: 72, width: 120, height: 28 } },
    { id: "Link", box: { x: 375, y: 150, width: 0, height: 0 } },
  ])("of $id", ({ id, box }) => {
    expect(chosenBox(model, id)).toEqual(box);
  });

  it("of a flow with its name's place", () => {
    const label = { x: 1, y: 2, width: 3, height: 4 };
    const placed = { ...model, flows: model.flows.map((flow) => ({ ...flow, label })) };
    expect(chosenBox(placed, "Flow_a")).toEqual(label);
  });

  it("of nothing that is not there", () => {
    expect(chosenBox(rename(model, "Task", "x"), "Gone")).toBeNull();
  });
});
