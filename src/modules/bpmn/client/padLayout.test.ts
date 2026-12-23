// RF-PN-16, CU-22 step 3: the buttons beside the chosen element go in rows of three at its right, at its left when
// there is no room, and always inside the canvas.
import { describe, expect, it } from "vitest";
import { padLayout } from "./padLayout";

const screen = { width: 800, height: 600 };

describe("padLayout (RF-PN-16)", () => {
  it("puts the buttons in rows of three at the element's top right", () => {
    expect(
      padLayout(4, { size: 28, gap: 4, box: { x: 100, y: 50, width: 100, height: 80 }, screen }),
    ).toEqual([
      { x: 210, y: 50 },
      { x: 242, y: 50 },
      { x: 274, y: 50 },
      { x: 210, y: 82 },
    ]);
  });

  it("puts them at the element's left when they would leave the canvas on the right", () => {
    const [first] = padLayout(3, {
      size: 28,
      gap: 4,
      box: { x: 650, y: 50, width: 100, height: 80 },
      screen,
    });
    expect(first).toEqual({ x: 548, y: 50 });
  });

  it("keeps them inside the canvas for an element larger than it", () => {
    const [first] = padLayout(7, {
      size: 44,
      gap: 8,
      box: { x: -50, y: -300, width: 2000, height: 2000 },
      screen,
    });
    expect(first).toEqual({ x: 0, y: 0 });
    const [low] = padLayout(2, { size: 44, gap: 8, box: { x: 10, y: 590, width: 10, height: 10 }, screen });
    expect(low).toEqual({ x: 30, y: 556 });
  });
});
