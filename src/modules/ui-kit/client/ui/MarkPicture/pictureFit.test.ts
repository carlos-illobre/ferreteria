// RF-EM-04: where a finger is in the picture, however big it is seen.
import { expect, it } from "vitest";
import { pictureFit } from "./pictureFit";

const wide = { width: 1366, height: 768 };
const tall = { width: 390, height: 844 };

it("RF-EM-04: as big as fits, in the middle, smaller or bigger than itself", () => {
  expect(pictureFit.in({ width: 683, height: 500 }, wide)).toEqual({ scale: 0.5, left: 0, top: 58 });
  expect(pictureFit.in({ width: 1000, height: 1688 }, tall)).toEqual({ scale: 2, left: 110, top: 0 });
});

it("RF-EM-04: the same place of the picture before and after the phone turns", () => {
  const spot = { x: 100, y: 200 };
  for (const box of [
    { width: 374, height: 700 },
    { width: 828, height: 260 },
  ]) {
    const fit = pictureFit.in(box, tall);
    const place = { x: fit.left + spot.x * fit.scale, y: fit.top + spot.y * fit.scale };
    const seen = pictureFit.spotAt(place, fit, tall);
    expect([seen.x, seen.y].map((dots) => Math.round(dots * 1000) / 1000)).toEqual([100, 200]);
  }
});

it("RF-EM-04: beside the picture, its edge", () => {
  const fit = pictureFit.in({ width: 1000, height: 1688 }, tall);
  expect(pictureFit.spotAt({ x: 20, y: 1700 }, fit, tall)).toEqual({ x: 0, y: 844 });
  expect(pictureFit.spotAt({ x: 990, y: -5 }, fit, tall)).toEqual({ x: 390, y: 0 });
});

it("RF-EM-04: the line goes by the picture; seen small, by what is seen", () => {
  expect(pictureFit.penSize({ scale: 1, left: 0, top: 0 }, { width: 960, height: 480 })).toBe(4);
  expect(pictureFit.penSize({ scale: 0.25, left: 0, top: 0 }, { width: 960, height: 480 })).toBe(14.4);
});
