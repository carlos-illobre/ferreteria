// RF-PN-05, CU-22 steps 3 and 4: pressing on the drawing places, chooses and starts moving, or moves the drawing.
import { describe, expect, it } from "vitest";
import { defaultBpmnLimits } from "../shared/bpmnLimits";
import { atPoint, fewElements, openCanvas } from "./canvasFixtures";
import type { CanvasState } from "./canvasState";
import { pooledProcess, simpleProcess } from "./editorFixtures";
import { pressCanvas } from "./pressCanvas";

const model = pooledProcess();
const press = (
  state: CanvasState,
  { x, y }: { x: number; y: number },
  more: { isShift?: boolean; isTouch?: boolean; isEdit?: boolean } = {},
) =>
  pressCanvas(state, {
    at: atPoint({ x, y }),
    isShift: false,
    isTouch: false,
    isEdit: true,
    limits: defaultBpmnLimits,
    ...more,
  });

describe("pressCanvas (RF-PN-05)", () => {
  it("in the viewer only moves the drawing", () => {
    const { state } = press(openCanvas(model), { x: 250, y: 100 }, { isEdit: false });
    expect(state.selected).toEqual([]);
    expect(state.drag).toEqual({ kind: "pan", from: { x: 250, y: 100 }, start: { x: 0, y: 0, scale: 1 } });
  });

  it("chooses a node and starts moving it", () => {
    const { state } = press(openCanvas(model, { naming: "Store" }), { x: 250, y: 100 });
    expect(state.selected).toEqual(["Task"]);
    expect(state.naming).toBeNull();
    expect(state.drag).toEqual({ kind: "move", ids: ["Task"], from: { x: 250, y: 100 }, preview: null });
  });

  it("keeps the others chosen when pressing one of them, so they move together", () => {
    const { state } = press(openCanvas(model, { selected: ["Store", "Task", "Lane_a"] }), { x: 250, y: 100 });
    expect(state.selected).toEqual(["Store", "Task", "Lane_a"]);
    expect(state.drag).toMatchObject({ kind: "move", ids: ["Store", "Task"] });
  });

  it("adds or takes out with shift", () => {
    const added = press(
      openCanvas(model, { selected: ["Store"] }),
      { x: 250, y: 100 },
      { isShift: true },
    ).state;
    expect(added.selected).toEqual(["Store", "Task"]);
    const taken = press(added, { x: 250, y: 100 }, { isShift: true }).state;
    expect(taken.selected).toEqual(["Store"]);
    expect(taken.drag).toBeNull();
  });

  it("chooses a lane and moves the drawing from inside it", () => {
    const { state } = press(openCanvas(model), { x: 500, y: 60 });
    expect(state.selected).toEqual(["Lane_a"]);
    expect(state.drag).toMatchObject({ kind: "pan", from: { x: 500, y: 60 } });
  });

  it("chooses the participant and moves it from its name band", () => {
    const { state } = press(openCanvas(model), { x: 10, y: 60 });
    expect(state.selected).toEqual(["Pool"]);
    expect(state.drag).toMatchObject({ kind: "move", ids: ["Pool"] });
  });

  it("chooses a line without moving anything", () => {
    const { state } = press(openCanvas(model), { x: 160, y: 100 });
    expect(state.selected).toEqual(["Flow_a"]);
    expect(state.drag).toBeNull();
  });

  it("clears the choice on the background and moves the drawing", () => {
    const { state } = press(openCanvas(model, { selected: ["Task"] }), { x: 900, y: 900 });
    expect(state.selected).toEqual([]);
    expect(state.drag).toMatchObject({ kind: "pan" });
  });

  it("places the element waiting to be placed, chosen, and stops placing (CU-22 step 3)", () => {
    const { state, refusal } = press(openCanvas(model, { creating: "exclusive", pointer: { x: 1, y: 1 } }), {
      x: 400,
      y: 225,
    });
    const added = state.steps.present.nodes.at(-1);
    expect(refusal).toBeNull();
    expect(added).toMatchObject({ kind: "exclusive", bounds: { x: 375, y: 200, width: 50, height: 50 } });
    expect(state).toMatchObject({ selected: [added?.id], creating: null, pointer: null });
  });

  it("refuses to place past the limit of elements (RF-PN-13)", () => {
    const before = openCanvas(model, { creating: "task" });
    const { state, refusal } = pressCanvas(before, {
      at: atPoint({ x: 400, y: 225 }),
      isShift: false,
      isTouch: false,
      isEdit: true,
      limits: fewElements(12),
    });
    expect(refusal?.code).toBe("too_many_elements");
    expect(state.steps).toBe(before.steps);
    expect(state.creating).toBeNull();
  });

  it("reaches a line 22 px away with a finger and 6 px with the mouse (RF-PN-16, RNF-06)", () => {
    const simple = openCanvas(simpleProcess());
    expect(press(simple, { x: 160, y: 121 }, { isTouch: true }).state.selected).toEqual(["Flow_a"]);
    expect(press(simple, { x: 160, y: 121 }).state.selected).toEqual([]);
    expect(press(simple, { x: 160, y: 123 }, { isTouch: true }).state.selected).toEqual([]);
  });

  it("keeps the shapes' reach for a finger, and a shape wins over a line it touches (RF-PN-16, RNF-06)", () => {
    const simple = openCanvas(simpleProcess());
    expect(press(simple, { x: 196, y: 100 }, { isTouch: true }).state.selected).toEqual(["Task"]);
    expect(press(simple, { x: 185, y: 100 }, { isTouch: true }).state.selected).toEqual(["Flow_a"]);
    expect(press(simple, { x: 250, y: 160 }, { isTouch: true }).state.selected).toEqual(["Link"]);
    expect(press(simple, { x: 250, y: 145 }, { isTouch: true }).state.selected).toEqual(["Task"]);
  });
});
