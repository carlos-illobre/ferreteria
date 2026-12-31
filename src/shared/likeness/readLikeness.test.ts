// RF-VE-16, RF-VE-17: a text as it is compared, and what it is remembered by.
import { describe, expect, it } from "vitest";
import { likenessKey } from "./likenessKey";
import { readLikeness } from "./readLikeness";

const words = (text: string): string[] => readLikeness(text).words.map(({ word }) => word);

describe("the words of a text", () => {
  it.each([
    ["Tornillos", "torn."],
    ["PINCELES", "pincel"],
    ["Aires", "aire"],
    ["Lápices", "lápiz"],
    ["Ejes", "eje"],
    ["Galvanizada", "galv"],
    ["Plásticas", "plástico"],
    ["blanca", "bco"],
    ["negros", "nga."],
    ["llaves", "Llave"],
  ])("«%s» is «%s»", (one, other) => {
    expect(words(one)).toEqual(words(other));
  });

  it("what says nothing is left out, and each word goes once", () => {
    expect(words("Tapa p/ la caja de luz, c/u, y caja")).toEqual(["tapa", "caja", "luz"]);
  });

  it("«c/» and «s/» are said; a dot says the word is cut", () => {
    expect(readLikeness("candado c/ llave").hasWith).toBe(true);
    expect(words("candado s/ llave")).toEqual(["candad", "sin", "llave"]);
    expect(readLikeness("silic. neutra").words).toEqual([
      { word: "silic", isCut: true, isWhole: false },
      { word: "neutra", isCut: false, isWhole: true },
    ]);
  });
});

describe("what a text is remembered by (RF-VE-17)", () => {
  it("the same however it is written", () => {
    const keys = ["torn. 8x50", "Tornillos 8 x 50", "TORNILLO 8×50", "el tornillo de 8 por 50"].map(
      likenessKey,
    );
    expect(new Set(keys)).toEqual(new Set(["tornillo 8 x 50"]));
  });

  it("another measure, or another unit, is another", () => {
    const keys = ["cinta 20 m", "cinta 20 mm", "cinta 20", "cinta 20 x 5", "cinta 20 5"].map(likenessKey);
    expect(new Set(keys).size).toBe(5);
  });
});
