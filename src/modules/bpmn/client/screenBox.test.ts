// ADR-0051 §3: a box of the drawing on the screen, where the drawing sits and at its scale.
import { describe, expect, it } from "vitest";
import { screenBox } from "./screenBox";

describe("screenBox", () => {
  it("scales and places the box", () => {
    expect(screenBox({ x: 10, y: 20, width: 100, height: 40 }, { x: 5, y: -5, scale: 2 })).toEqual({
      x: 25,
      y: 35,
      width: 200,
      height: 80,
    });
  });
});
