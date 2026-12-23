// RF-PN-16: two fingers zoom around the point between them, and the drawing follows their middle.
import { describe, expect, it } from "vitest";
import { pinch } from "./pinch";
import { viewport } from "./viewport";

const view = { x: 10, y: 20, scale: 1 };

describe("pinch (RF-PN-16)", () => {
  it("zooms in as the fingers part and out as they close, keeping the point between them still", () => {
    const started = pinch.start({ x: 100, y: 200 }, { x: 200, y: 200 }, view);
    const under = viewport.toDrawing(view, { x: 150, y: 200 });
    const apart = pinch.viewOf(started, { x: 50, y: 200 }, { x: 250, y: 200 });
    expect(apart.scale).toBe(2);
    expect(viewport.toDrawing(apart, { x: 150, y: 200 })).toEqual(under);
    const closer = pinch.viewOf(started, { x: 125, y: 200 }, { x: 175, y: 200 });
    expect(closer.scale).toBe(0.5);
    expect(viewport.toDrawing(closer, { x: 150, y: 200 })).toEqual(under);
  });

  it("moves the drawing with the fingers' middle", () => {
    const started = pinch.start({ x: 100, y: 200 }, { x: 200, y: 200 }, view);
    expect(pinch.viewOf(started, { x: 130, y: 250 }, { x: 230, y: 250 })).toEqual({ x: 40, y: 70, scale: 1 });
  });

  it("does not zoom without end from two fingers on one pixel", () => {
    const started = pinch.start({ x: 100, y: 100 }, { x: 100, y: 100 }, view);
    expect(pinch.viewOf(started, { x: 100, y: 100 }, { x: 140, y: 100 }).scale).toBe(4);
  });
});
