// RF-PN-05, CU-22 step 4: letting go records what a drag showed, or joins the two elements of a connection the
// standard allows (checked against the limit of elements); otherwise nothing changes.
import { describe, expect, it } from "vitest";
import { defaultBpmnLimits } from "../shared/bpmnLimits";
import { fewElements, openCanvas } from "./canvasFixtures";
import { editHistory } from "./editHistory";
import { pooledProcess } from "./editorFixtures";
import { moveElements } from "./moveElements";
import { releasePointer } from "./releasePointer";

const model = pooledProcess();
const from = { x: 0, y: 0 };

describe("releasePointer (RF-PN-05)", () => {
  it("records a move that showed a change, as one step, keeping the choice", () => {
    const preview = moveElements(model, ["Task"], { x: 10, y: 0 });
    const { state } = releasePointer(
      openCanvas(model, { selected: ["Task"], drag: { kind: "move", ids: ["Task"], from, preview } }),
      defaultBpmnLimits,
    );
    expect(state.steps.present).toBe(preview);
    expect(state.selected).toEqual(["Task"]);
    expect(state.drag).toBeNull();
    expect(editHistory.undo(state.steps).present).toBe(model);
  });

  it("records nothing for a press that did not move, nor for a pan", () => {
    const pressed = releasePointer(
      openCanvas(model, { drag: { kind: "move", ids: ["Task"], from, preview: null } }),
      defaultBpmnLimits,
    );
    expect(editHistory.canUndo(pressed.state.steps)).toBe(false);
    const panned = releasePointer(
      openCanvas(model, { drag: { kind: "pan", from, start: { x: 0, y: 0, scale: 1 } } }),
      defaultBpmnLimits,
    );
    expect(panned.state.drag).toBeNull();
    expect(releasePointer(openCanvas(model), defaultBpmnLimits).state.drag).toBeNull();
  });

  it("joins the source with the element reached, keeping the source chosen (CU-22 step 4)", () => {
    const { state } = releasePointer(
      openCanvas(model, { drag: { kind: "connect", fromId: "Store", to: from, target: "End" } }),
      defaultBpmnLimits,
    );
    expect(state.steps.present.flows.at(-1)).toMatchObject({ source: "Store", target: "End" });
    expect(state.selected).toEqual(["Store"]);
  });

  it("does nothing when let go over no element it may reach", () => {
    const state = openCanvas(model, { drag: { kind: "connect", fromId: "Store", to: from, target: null } });
    expect(releasePointer(state, defaultBpmnLimits).state.steps).toBe(state.steps);
  });

  it("refuses a connection past the limit of elements (RF-PN-13)", () => {
    const state = openCanvas(model, { drag: { kind: "connect", fromId: "Store", to: from, target: "End" } });
    const { refusal } = releasePointer(state, fewElements(12));
    expect(refusal?.code).toBe("too_many_elements");
  });
});
