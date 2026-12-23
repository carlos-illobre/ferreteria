// RF-PN-18: an element reached with the keys is brought into the screen, the drawing moving as little as it can.
import { describe, expect, it } from "vitest";
import { revealBox } from "./revealBox";

const view = { x: 0, y: 0, scale: 1 };
const screen = { width: 400, height: 300 };
const box = (x: number, y: number, width = 100) => ({ x, y, width, height: 80 });

describe("revealBox (RF-PN-18)", () => {
  it("leaves the drawing where it is when the box is on the screen", () => {
    expect(revealBox(view, box(50, 50), screen)).toBe(view);
  });

  it("moves the drawing the least, with a margin, from any side", () => {
    expect(revealBox(view, box(500, 50), screen)).toEqual({ x: -224, y: 0, scale: 1 });
    expect(revealBox(view, box(-200, 50), screen)).toEqual({ x: 224, y: 0, scale: 1 });
    expect(revealBox(view, box(50, 400), screen)).toEqual({ x: 0, y: -204, scale: 1 });
    expect(revealBox(view, box(50, 0), screen)).toEqual({ x: 0, y: 24, scale: 1 });
  });

  it("counts the drawing's place and scale", () => {
    expect(revealBox({ x: -100, y: 0, scale: 2 }, box(300, 50), screen)).toEqual({ x: -424, y: 0, scale: 2 });
  });

  it("shows the top left of a box larger than the screen", () => {
    expect(revealBox(view, box(100, 100, 600), screen)).toEqual({ x: -76, y: 0, scale: 1 });
  });

  it("does not move before the screen is measured", () => {
    expect(revealBox(view, box(900, 900), { width: 0, height: 0 })).toBe(view);
  });
});
