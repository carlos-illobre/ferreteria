// RF-PN-02, RF-PN-03: a participant with its name band and its name turned up; each lane right of the band, with its
// name turned up along its side.
import { describe, expect, it } from "vitest";
import type { Participant } from "../../shared/types";
import { poolParts } from "./poolParts";

const pool: Participant = {
  id: "P",
  name: "Local",
  bounds: { x: 0, y: 0, width: 600, height: 300 },
  lanes: [
    { id: "A", name: "Mostrador", height: 100 },
    { id: "B", name: "", height: 200 },
  ],
};

describe("poolParts (RF-PN-03)", () => {
  it("draws the participant, its band and its name turned up in the band's middle", () => {
    expect(poolParts.pool(pool)).toEqual([
      { tag: "rect", part: "bpmnPool", attrs: { x: 0, y: 0, width: 600, height: 300 } },
      { tag: "rect", part: "bpmnPoolBand", attrs: { x: 0, y: 0, width: 30, height: 300 } },
      {
        tag: "text",
        part: "bpmnName",
        attrs: {
          x: 15,
          y: 150,
          "text-anchor": "middle",
          "dominant-baseline": "central",
          transform: "rotate(-90 15 150)",
        },
        text: "Local",
      },
    ]);
  });

  it("draws each lane right of the band, with its name, in two lines at most", () => {
    const [first, second] = poolParts.lanes({
      ...pool,
      lanes: [
        { id: "A", name: "palabra ".repeat(20), height: 100 },
        { id: "B", name: "", height: 200 },
      ],
    });
    expect(first?.[0]).toEqual({
      tag: "rect",
      part: "bpmnLane",
      attrs: { x: 30, y: 0, width: 570, height: 100 },
    });
    const names = first?.slice(1) ?? [];
    expect(names).toHaveLength(2);
    // Turned up around the first line's start, the second line stacks to its right.
    expect(names.map(({ attrs }) => [attrs["x"], attrs["y"], attrs["transform"]])).toEqual([
      [38, 50, "rotate(-90 38 50)"],
      [38, 64, "rotate(-90 38 50)"],
    ]);
    expect(names[1]?.text).toMatch(/…$/);
    expect(second).toEqual([
      { tag: "rect", part: "bpmnLane", attrs: { x: 30, y: 100, width: 570, height: 200 } },
    ]);
  });
});
