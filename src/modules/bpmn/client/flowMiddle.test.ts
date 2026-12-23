// ADR-0051 §3: the middle of a line is halfway along its middle segment.
import { describe, expect, it } from "vitest";
import { flowMiddle } from "./flowMiddle";

describe("flowMiddle", () => {
  it.each([
    {
      points: [
        { x: 0, y: 0 },
        { x: 100, y: 0 },
      ],
      middle: { x: 50, y: 0 },
    },
    {
      points: [
        { x: 0, y: 0 },
        { x: 0, y: 40 },
        { x: 100, y: 40 },
      ],
      middle: { x: 50, y: 40 },
    },
    {
      points: [
        { x: 0, y: 0 },
        { x: 50, y: 0 },
        { x: 50, y: 60 },
        { x: 90, y: 60 },
      ],
      middle: { x: 50, y: 30 },
    },
  ])("of $points.length points", ({ points, middle }) => {
    expect(flowMiddle(points)).toEqual(middle);
  });
});
