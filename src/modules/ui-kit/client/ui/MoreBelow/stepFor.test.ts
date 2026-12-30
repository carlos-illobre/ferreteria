// docs/ux/lineamientos.md «Scroll»: how much a tap on the arrow of «more below» goes down.
import { describe, expect, it } from "vitest";
import { stepFor } from "./stepFor";

const row = (top: number, bottom: number) => ({ left: 0, right: 400, top, bottom });
const step = (below: number, controls: ReturnType<typeof row>[] = []): number =>
  stepFor({ width: 400, height: 500, below, controls });

describe("a tap on the arrow", () => {
  it("goes down most of the box", () => expect(step(2000)).toBe(400));

  it("less, if there the arrow would have no place", () => expect(step(2000, [row(880, 920)])).toBe(376));

  it("most of it when no place is good, or when it gets to the end", () => {
    expect(step(2000, [row(600, 1400)])).toBe(400);
    expect(step(380, [row(830, 880)])).toBe(400);
  });
});
