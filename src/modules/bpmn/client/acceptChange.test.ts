// RF-PN-05, RF-PN-13: a change is one more step to undo; one that adds something past the limit of elements is
// refused and changes nothing.
import { describe, expect, it } from "vitest";
import { addNode } from "./addNode";
import { acceptChange } from "./acceptChange";
import { fewElements, openCanvas } from "./canvasFixtures";
import { editHistory } from "./editHistory";
import { simpleProcess } from "./editorFixtures";

const model = simpleProcess();
const added = addNode(model, "task", { x: 600, y: 100 });

describe("acceptChange (RF-PN-13)", () => {
  it("records the change and chooses what it says", () => {
    const { state, refusal } = acceptChange(
      openCanvas(model),
      { model: added.model, selected: [added.id], adds: true },
      fewElements(100),
    );
    expect(refusal).toBeNull();
    expect(state.steps.present).toBe(added.model);
    expect(state.selected).toEqual([added.id]);
    expect(editHistory.canUndo(state.steps)).toBe(true);
  });

  it("refuses an addition past the limit of elements, without changing anything", () => {
    // simpleProcess has 7 elements; the limit is cut to the module's minimum only by clampBpmnLimits.
    const before = openCanvas(model);
    const { state, refusal } = acceptChange(
      before,
      { model: added.model, selected: [], adds: true },
      fewElements(7),
    );
    expect(state).toBe(before);
    expect(refusal).toMatchObject({ code: "too_many_elements", limit: 7 });
  });

  it("does not count elements for a change that adds nothing", () => {
    const { refusal } = acceptChange(
      openCanvas(model),
      { model: added.model, selected: [], adds: false },
      fewElements(1),
    );
    expect(refusal).toBeNull();
  });
});
