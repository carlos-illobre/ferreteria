// RF-PN-05, CU-22 step 4: moving the pointer moves what was pressed (after a small threshold), the lane's edge, the
// drawing, or the line being connected, which marks only an element it may reach; otherwise it marks what is under
// the mouse, and the element waiting to be placed follows it.
import { describe, expect, it } from "vitest";
import { atPoint, openCanvas } from "./canvasFixtures";
import { type Drag, canvasState } from "./canvasState";
import { dragPointer } from "./dragPointer";
import { pooledProcess } from "./editorFixtures";

const model = pooledProcess();
const dragging = (drag: Drag) => openCanvas(model, { drag });
const move: Drag = { kind: "move", ids: ["Task"], from: { x: 250, y: 100 }, preview: null };

describe("dragPointer (RF-PN-05)", () => {
  it("does not move before the pointer passes the threshold", () => {
    const state = dragging(move);
    expect(dragPointer(state, atPoint({ x: 251.6, y: 101 }), true)).toBe(state);
  });

  it("shows the pressed elements moved by whole pixels, their lines following", () => {
    const next = dragPointer(dragging(move), atPoint({ x: 290.4, y: 110 }), true);
    const preview = canvasState.shown(next);
    expect(preview.nodes[1]?.bounds).toEqual({ x: 240, y: 70, width: 100, height: 80 });
    expect(preview.flows[0]?.waypoints.at(-1)).toEqual({ x: 240, y: 110 });
    expect(next.steps.present).toBe(model);
  });

  it("keeps showing a move once started, even back near the start", () => {
    const started = dragPointer(dragging(move), atPoint({ x: 300, y: 100 }), true);
    const back = dragPointer(started, atPoint({ x: 251, y: 100 }), true);
    expect(canvasState.shown(back).nodes[1]?.bounds.x).toBe(201);
  });

  it("shows a lane taller by what the pointer moved", () => {
    const next = dragPointer(
      dragging({ kind: "resize", laneId: "Lane_b", from: { x: 0, y: 300 }, height: 150, preview: null }),
      atPoint({ x: 0, y: 350 }),
      true,
    );
    expect(canvasState.shown(next).participants[0]?.lanes[1]?.height).toBe(200);
  });

  it("moves the drawing by what the pointer moved on the screen", () => {
    const next = dragPointer(
      dragging({ kind: "pan", from: { x: 10, y: 10 }, start: { x: 5, y: 5, scale: 2 } }),
      atPoint({ x: 30, y: 0 }),
      false,
    );
    expect(next.view).toEqual({ x: 25, y: -5, scale: 2 });
  });

  it("marks only an element the new line may reach (CU-22)", () => {
    const connecting = dragging({ kind: "connect", fromId: "Store", to: { x: 0, y: 0 }, target: null });
    expect(dragPointer(connecting, atPoint({ x: 400, y: 100 }), true).drag).toMatchObject({
      to: { x: 400, y: 100 },
      target: "End",
    });
    expect(dragPointer(connecting, atPoint({ x: 100, y: 100 }), true).drag).toMatchObject({ target: null });
    expect(dragPointer(connecting, atPoint({ x: 900, y: 900 }), true).drag).toMatchObject({ target: null });
  });

  it("marks the element under the mouse in the editor only, and nothing new when it is the same", () => {
    const state = openCanvas(model);
    const over = dragPointer(state, atPoint({ x: 400, y: 100 }), true);
    expect(over.hovered).toBe("End");
    expect(dragPointer(over, atPoint({ x: 401, y: 100 }), true)).toBe(over);
    expect(dragPointer(state, atPoint({ x: 400, y: 100 }), false)).toBe(state);
  });

  it("takes along the element waiting to be placed", () => {
    expect(
      dragPointer(openCanvas(model, { creating: "task" }), atPoint({ x: 7, y: 8 }), true).pointer,
    ).toEqual({ x: 7, y: 8 });
  });
});
