// RNF-30, RF-VE-05: the words a product is searched by, folded and never without end.
import { expect, it } from "vitest";
import { searchWords } from "./searchWords";

it("RF-VE-05: folded, and none of nothing", () => {
  expect(searchWords("  Silicona  Acética ")).toEqual(["silicona", "acetica"]);
  expect(searchWords(" ")).toEqual([]);
});

it("RNF-30: only the first twenty", () => {
  expect(searchWords("a ".repeat(1200))).toHaveLength(20);
});
