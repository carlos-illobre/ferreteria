// Where a floating card opens next to what opened it (the calendar of CU-10 and CU-12, the menus): below, flipped
// up when it does not fit, never closer than 12 px to the window's edges (ADR-0009, the computer's 1366 × 768).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { placePopover, type PopoverPlacement } from "./placePopover";

const rect = (...[left = 0, top = 0, width = 0, height = 0]: number[]): DOMRect =>
  ({ left, top, width, height, right: left + width, bottom: top + height }) as DOMRect;

const place = (
  anchor: DOMRect,
  placement: PopoverPlacement = {},
  size = { width: 300, height: 200 },
): { isUp: boolean; left: string; top: string } => {
  const popover = { offsetWidth: size.width, offsetHeight: size.height, style: { left: "", top: "" } };
  const isUp = placePopover(
    { getBoundingClientRect: () => anchor } as Element,
    popover as HTMLElement,
    placement,
  );
  return { isUp, ...popover.style };
};

beforeEach(() => {
  vi.stubGlobal("innerWidth", 1366);
  vi.stubGlobal("innerHeight", 768);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("placePopover", () => {
  it("CU-10: below its field, 6 px under it and on its left edge", () => {
    expect(place(rect(100, 100, 200, 40))).toEqual({ isUp: false, left: "100px", top: "146px" });
  });

  it("CU-12: near the bottom it does not fit below, so it opens above", () => {
    expect(place(rect(100, 600, 200, 40))).toEqual({ isUp: true, left: "100px", top: "394px" });
  });

  it("ADR-0009: near the right edge it moves left so it stays 12 px inside the window", () => {
    expect(place(rect(1200, 100, 100, 40))).toEqual({ isUp: false, left: "1054px", top: "146px" });
  });

  it("ADR-0009: never closer than 12 px to the left or top edge", () => {
    expect(place(rect(0, 100, 40, 40), { side: "top" })).toEqual({ isUp: true, left: "12px", top: "12px" });
  });

  it("CU-01: the user's menu opens above its button, 8 px over it", () => {
    expect(place(rect(20, 700, 200, 48), { side: "top" })).toEqual({
      isUp: true,
      left: "20px",
      top: "492px",
    });
  });

  it("ADR-0009: at the right of its anchor, kept inside the window's height", () => {
    expect(place(rect(60, 100, 40, 40), { side: "right" })).toEqual({
      isUp: false,
      left: "108px",
      top: "100px",
    });
    expect(place(rect(60, 700, 40, 40), { side: "right" })).toEqual({
      isUp: false,
      left: "108px",
      top: "556px",
    });
  });

  it("CU-03: aligned to its anchor's right edge (the board card's «Mover»)", () => {
    expect(place(rect(500, 100, 40, 40), { isAlignedRight: true })).toEqual({
      isUp: false,
      left: "240px",
      top: "146px",
    });
  });
});
