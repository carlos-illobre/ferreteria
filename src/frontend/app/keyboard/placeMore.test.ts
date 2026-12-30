// RF-TE-19: «Otras cosas» goes beside the marked row, never over it, or below the header's actions.
import { describe, expect, it } from "vitest";
import { placeMore } from "./placeMore";

const screen = { width: 1366, height: 768 };
const menu = { width: 300, height: 340 };
const at = (left: number, top: number, right: number) => ({
  left,
  top,
  right,
  bottom: top + 100,
  start: 250,
});
const place = (near: ReturnType<typeof at>, isRow = true) => placeMore({ ...near, isRow }, menu, screen);

describe("RF-TE-19: where «Otras cosas» goes", () => {
  it("at the right of the row, if it fits", () =>
    expect(place(at(285, 200, 968))).toEqual({ left: 980, top: 200 }));

  it("else at its left", () => expect(place(at(960, 200, 1330))).toEqual({ left: 648, top: 200 }));

  it("whole on the screen, with a row at the bottom", () => expect(place(at(285, 700, 968)).top).toBe(416));

  it("not over the side menu: a row as wide as the screen has it below, by its buttons, or above", () => {
    expect(place(at(285, 100, 1330))).toEqual({ left: 1030, top: 206 });
    expect(place(at(285, 500, 1330))).toEqual({ left: 1030, top: 154 });
  });

  it("the header's, below the first of its buttons", () =>
    expect(place(at(500, 20, 600), false)).toEqual({ left: 500, top: 126 }));
});
