// ADR-0051 §3: a point of the canvas is also a point of the drawing, wherever the drawing sits.
import { describe, expect, it } from "vitest";
import { pointerAt, reachAt } from "./pointerAt";

describe("pointerAt", () => {
  it("reaches lines 22 px away on the screen with a finger, 6 px with the mouse, shapes 6 px (RF-PN-16, RNF-06)", () => {
    expect(reachAt(2, true)).toEqual({ shape: 3, line: 11 });
    expect(reachAt(2, false)).toEqual({ shape: 3, line: 3 });
  });

  it("gives the screen point and the drawing's", () => {
    expect(pointerAt({ x: 10, y: 20, scale: 2 }, { x: 110, y: 60 })).toEqual({
      screen: { x: 110, y: 60 },
      drawing: { x: 50, y: 20 },
    });
  });
});
