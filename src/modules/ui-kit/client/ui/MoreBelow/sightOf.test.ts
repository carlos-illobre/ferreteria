// docs/ux/lineamientos.md «Scroll»: what a box has at its bottom edge, from its own corner.
import { expect, it } from "vitest";
import { sightOf } from "./sightOf";

type Corners = [left: number, top: number, right: number, bottom: number];
const placed = ([left, top, right, bottom]: Corners, dataset = {}) => ({
  offsetHeight: bottom - top,
  dataset,
  getBoundingClientRect: () => ({ left, top, right, bottom, height: bottom - top }),
});
const boxWith = (children: unknown[], pressed: unknown[], offsetHeight = 102): HTMLElement =>
  ({
    ...placed([10, 20, 212, 122]),
    ...{ offsetHeight, clientLeft: 1, clientTop: 1, clientWidth: 200, clientHeight: 100 },
    ...{ children, querySelectorAll: () => pressed },
  }) as unknown as HTMLElement;

it("how much is left under it, and where what can be pressed is; what is not drawn does not count", () => {
  const last = placed([11, 60, 211, 171]);
  const box = boxWith(
    [placed([11, 21, 211, 60]), last, placed([0, 0, 0, 0]), placed([0, 0, 9, 900], { moreBelow: "" })],
    [placed([21, 101, 61, 141]), placed([0, 0, 0, 0])],
  );
  expect(sightOf(box)).toEqual({
    ...{ width: 200, height: 100, below: 50 },
    controls: [{ left: 10, right: 50, top: 80, bottom: 120 }],
  });
});

it("drawn at half its size while it comes in, the same", () =>
  expect(sightOf(boxWith([placed([11, 21, 111, 96])], [], 204)).below).toBe(51));

it("empty and not drawn, nothing is left", () =>
  expect(sightOf({ ...boxWith([], [], 0), ...placed([0, 0, 0, 0]) } as unknown as HTMLElement).below).toBe(
    0,
  ));
