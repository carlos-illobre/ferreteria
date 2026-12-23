// ADR-0051 §3: the canvas opens with nothing chosen, shows a drag's model until it ends, and says what the pointer
// is doing.
import { describe, expect, it } from "vitest";
import { openCanvas } from "./canvasFixtures";
import { canvasState } from "./canvasState";
import { simpleProcess } from "./editorFixtures";

const model = simpleProcess();
const preview = { ...model, nodes: [] };

describe("canvasState", () => {
  it("opens on the model with nothing chosen nor going on", () => {
    const state = canvasState.open(model, { x: 1, y: 2, scale: 3 });
    expect(state).toMatchObject({ view: { x: 1, y: 2, scale: 3 }, selected: [], drag: null, naming: null });
    expect(canvasState.shown(state)).toBe(model);
    expect([canvasState.isDragging(state), canvasState.targetOf(state), canvasState.markOf(state)]).toEqual([
      false,
      null,
      null,
    ]);
  });

  it("shows the model a move or a resize is showing, and the present one before it shows any", () => {
    const from = { x: 0, y: 0 };
    expect(canvasState.shown(openCanvas(model, { drag: { kind: "move", ids: [], from, preview } }))).toBe(
      preview,
    );
    expect(
      canvasState.shown(openCanvas(model, { drag: { kind: "move", ids: [], from, preview: null } })),
    ).toBe(model);
    const pan = openCanvas(model, { drag: { kind: "pan", from, start: { x: 0, y: 0, scale: 1 } } });
    expect(canvasState.shown(pan)).toBe(model);
    expect([canvasState.isDragging(pan), canvasState.markOf(pan)]).toEqual([true, "bpmnIs-pan"]);
  });

  it("marks the element a new line would reach, and does not count connecting as dragging", () => {
    const state = openCanvas(model, {
      drag: { kind: "connect", fromId: "Task", to: { x: 0, y: 0 }, target: "End" },
    });
    expect([canvasState.targetOf(state), canvasState.isDragging(state)]).toEqual(["End", false]);
  });

  it("marks the canvas while an element waits to be placed", () => {
    expect(canvasState.markOf(openCanvas(model, { creating: "task" }))).toBe("bpmnIsPlacing");
  });
});
