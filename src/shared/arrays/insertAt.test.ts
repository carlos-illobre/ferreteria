// Cases of putting an item back where it was (RNF-08: an undone removal returns to its place).
import { describe, expect, it } from "vitest";
import { insertAt } from "./insertAt";

describe("insertAt", () => {
  it.each([
    ["RNF-08: an undone removal returns to the start", 0, ["b", "a", "c"]],
    ["RNF-08: an undone removal returns to the middle", 1, ["a", "b", "c"]],
    ["RNF-08: an undone removal returns to the end", 2, ["a", "c", "b"]],
  ])("%s", (_, index, expected) => {
    const list = ["a", "c"];
    expect(insertAt(list, index, "b")).toEqual(expected);
    expect(list).toEqual(["a", "c"]);
  });
});
