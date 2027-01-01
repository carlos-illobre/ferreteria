// RF-VE-16: which words of the catalog a written one may be, and how sure it is.
import { describe, expect, it } from "vitest";
import { isOneLetterAway } from "./isOneLetterAway";
import { likenessRules as rules } from "./likenessRules";
import { type WordMatch, wordMatches } from "./wordMatches";

const words = "adhesivo cable canopla cinta gar lija lijadora m8 silic silicona transparente".split(" ");
const index = {
  words,
  places: new Map(words.map((word, at) => [word, [at]])),
  cutWords: new Map([
    ["silic", 5],
    ["gar", 3],
  ]),
};
const matches = (word: string, isCut = false): WordMatch[] =>
  wordMatches(index, { word, isCut, isWhole: /[aeo]$/.test(word) });
const match = (word: string, quality: number, isSure: boolean): WordMatch => ({ word, quality, isSure });

describe("the words a written one may be", () => {
  it("itself; a word it only begins is a doubt", () => {
    expect(matches("lija")).toEqual([
      match("lija", rules.whole, true),
      match("lijadora", rules.maybeBegins, false),
    ]);
  });

  it("an abbreviation is the beginning of a word, with its dot or without it", () => {
    expect(matches("transp")).toEqual([match("transparente", rules.begins, true)]);
    expect(matches("ad", true)).toEqual([match("adhesivo", rules.begins, true)]);
    expect(matches("ad")).toEqual([]);
  });

  it("«cano», which ends as a word does, may not be «canopla»", () => {
    expect(matches("cano")).toEqual([match("canopla", rules.maybeBegins, false)]);
  });

  it("the catalog's own abbreviation is the word written whole", () => {
    expect(matches("siliconado")).toEqual([match("silic", rules.begins, true)]);
    // «GAR.» may be of many.
    expect(matches("garra")).toEqual([match("gar", rules.begins, false)]);
  });

  it("a letter away, only if the catalog has nothing better; surer the longer it is", () => {
    expect(matches("adhecivo")).toEqual([match("adhesivo", rules.oneLetter, true)]);
    expect(matches("adhezivo")).toEqual([match("adhesivo", rules.oneLetter, true)]);
    expect(matches("cimta")).toEqual([match("cinta", rules.oneLetter, false)]);
    // Too short: «lipa» is as near to «lija» as to many others.
    expect(matches("lipa")).toEqual([]);
  });

  it("a word with a number is that one or none", () => {
    expect(matches("m8")).toEqual([match("m8", rules.whole, true)]);
    expect(matches("m9")).toEqual([]);
  });
});

it.each([
  ["cinta", "cimta", true],
  ["cinta", "cinnta", true],
  ["cinta", "cita", true],
  ["cinta", "cintas", true],
  ["cinta", "cinta", false],
  ["cinta", "cimtas", false],
  ["cinta", "cintazo", false],
  ["cinta", "tinca", false],
])("«%s» and «%s» are one letter away: %s", (one, other, expected) => {
  expect(isOneLetterAway(one, other)).toBe(expected);
});
