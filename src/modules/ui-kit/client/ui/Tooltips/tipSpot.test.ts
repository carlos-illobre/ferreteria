// RF-GE-14: why a button is off is read whole, wherever the button is.
import { expect, it } from "vitest";
import { tipSpot } from "./tipSpot";

const tip = { width: 200, height: 30 };
const page = { width: 1000, height: 700 };
const of = { left: 400, right: 500, top: 100, bottom: 140 };

it.each([
  ["below it, in its middle", { of }, { left: 350, top: 150, side: "below" }],
  [
    "above it, at the foot of the window",
    { of: { ...of, top: 640, bottom: 680 } },
    { left: 350, top: 600, side: "above" },
  ],
  ["never past the left edge", { of: { ...of, left: 0, right: 40 } }, { left: 8, top: 150, side: "below" }],
  [
    "never past the right edge",
    { of: { ...of, left: 960, right: 1000 } },
    { left: 792, top: 150, side: "below" },
  ],
  ["to its right, in the collapsed menu", { of, isRight: true }, { left: 510, top: 105, side: "right" }],
])("RF-GE-14: %s", (_, place, spot) => {
  expect(tipSpot({ tip, page, isRight: false, ...place })).toEqual(spot);
});
