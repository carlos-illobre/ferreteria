// Cases of putting together the items that share a key (RF-CC-04: the lines of each sale of an account).
import { describe, expect, it } from "vitest";
import { groupBy } from "./groupBy";

describe("groupBy", () => {
  it("RF-CC-04: each key with its items, in the order they came", () => {
    const lines = [
      { sale: "b", position: 0 },
      { sale: "a", position: 0 },
      { sale: "b", position: 1 },
    ];
    expect([...groupBy(lines, ({ sale }) => sale)]).toEqual([
      ["b", [lines[0], lines[2]]],
      ["a", [lines[1]]],
    ]);
  });

  it("RF-CC-04: nothing gives no groups", () => {
    expect(groupBy([], String).size).toBe(0);
  });
});
