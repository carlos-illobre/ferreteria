// ADR-0051 §3: a point of the canvas is also a point of the drawing, wherever the drawing sits.
import { describe, expect, it } from "vitest";
import { pointerAt } from "./pointerAt";

describe("pointerAt", () => {
  it("gives the screen point and the drawing's", () => {
    expect(pointerAt({ x: 10, y: 20, scale: 2 }, { x: 110, y: 60 })).toEqual({
      screen: { x: 110, y: 60 },
      drawing: { x: 50, y: 20 },
    });
  });
});
