// RF-LP-22 ADR-0067 §8: the number a person reads in a cell, without the engine's reading.
import { showsText } from "./shownDatum";
import { expect, it } from "vitest";
import { marksIn, shownNumbers } from "./shownNumbers";

const read = (text: string, ...column: string[]): number[] =>
  shownNumbers(text, marksIn(column)).map(({ value }) => value);

it("RF-LP-22: written as in Argentina and as in English", () => {
  expect(read("$ 1.234,50")).toEqual([1234.5]);
  expect(read("1,234.50")).toEqual([1234.5]);
  expect(read("1.234.567")).toEqual([1_234_567]);
  expect(read("0,125")).toEqual([0.125]);
  expect(read("12,5 %")).toEqual([12.5]);
  expect(read("350")).toEqual([350]);
  expect(read("consultar")).toEqual([]);
});

it("RF-LP-22: «1.234» is what its column says; alone, as in Argentina; if the column says both, nobody knows", () => {
  expect(read("1.234")).toEqual([1234]);
  expect(read("1.234", "99.50", "1,200.00")).toEqual([1.234]);
  expect(read("1,234", "99.50")).toEqual([1234]);
  expect(read("1.234", "99.50", "99,50")).toEqual([]);
});

it("RF-LP-22: how many decimals are seen, to allow only their rounding", () => {
  expect(shownNumbers("1.234,5 por 10", new Set())).toEqual([
    { value: 1234.5, decimals: 1 },
    { value: 10, decimals: 0 },
  ]);
});

it("RF-LP-22: a text without a word has nothing to compare", () => {
  expect(showsText([], "—")).toBe(true);
});
