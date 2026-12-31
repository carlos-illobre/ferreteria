// RF-GE-18: the sheet in full screen on the phone: pinched, it grows around the fingers, from the width of the screen up to four times.
import { expect, it } from "vitest";
import { pinchZoom } from "./pinchZoom";

const { pinched, drawnWidth } = pinchZoom;
const whole = { zoom: 1, left: 0, top: 300 };
const middle = { x: 100, y: 200 };

it("RF-GE-18: twice as far apart, twice as big, and what was under the fingers stays there", () => {
  const view = pinched(whole, { times: 2, from: middle, to: middle });
  expect(view).toEqual({ zoom: 2, left: 100, top: 800 });
});

it("RF-GE-18: two fingers that move together take the sheet with them", () => {
  const view = pinched({ zoom: 2, left: 100, top: 800 }, { times: 1, from: middle, to: { x: 90, y: 150 } });
  expect(view).toEqual({ zoom: 2, left: 110, top: 850 });
});

it("RF-GE-18: never narrower than the screen, nor over four times", () => {
  expect(pinched(whole, { times: 0.5, from: middle, to: middle })).toEqual(whole);
  expect(pinched(whole, { times: 9, from: middle, to: middle }).zoom).toBe(4);
});

it("RF-GE-18: drawn as wide as it is seen; pinched, up to what a phone can draw", () => {
  expect(drawnWidth({ box: 1170, paper: 1170 })).toBe(1170);
  expect(drawnWidth({ box: 1170, paper: 2340.4 })).toBe(2340);
  expect(drawnWidth({ box: 1170, paper: 4680 })).toBe(3400);
  expect(drawnWidth({ box: 3840, paper: 3840 })).toBe(3840);
});
