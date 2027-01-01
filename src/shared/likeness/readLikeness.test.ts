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
    ["caño p.v.c.", "caño pvc"],
  ])("«%s» is «%s»", (one, other) => {
    expect(words(one)).toEqual(words(other));
  });

  it("«pico» is not «pica»", () => {
    expect(words("pico")).not.toEqual(words("pica"));
  });

  it("what says nothing is left out, and each word goes once", () => {
    expect(words("Tapa p/ la caja de luz, c/u, y caja")).toEqual(["tapa", "caja", "luz"]);
  });

  it("«s/» is said, and of which word; a dot says the word is cut", () => {
    expect(readLikeness("candado s/ la llave").words).toMatchObject([
      { word: "candad", said: null },
      { word: "sin", said: null },
      { word: "llave", said: "sin" },
    ]);
    expect(readLikeness("silic. neutra").words).toMatchObject([
      { word: "silic", isCut: true, isWhole: false, said: null },
      { word: "neutra", isCut: false, isWhole: true, said: null },
    ]);
  });
});

describe("the letters of a text", () => {
  it.each([
    ["llave T 10", ["t"], []],
    ["tee H-H", ["h", "h"], []],
    ["caño P.V.C. 110", [], []],
    ["codo 20 mm a 90", [], []],
    ["clase A", ["a"], []],
    ["clase A 2x63", ["a"], []],
    ["ramal Y 110", ["y"], []],
    ["caja y tapa", [], ["y"]],
    ["perfil U aluminio", ["u"], []],
    ["plata u oro", [], ["u"]],
    ["tapa e hilo", [], ["e"]],
  ])("«%s»", (text, letters, joining) => {
    expect(readLikeness(text)).toMatchObject({ letters, joining });
  });
});

describe("what a text is remembered by (RF-VE-17)", () => {
  it.each([
    ["torn. 8x50", "TORN 8 X 50", "torn 8×50", " Torn.  8 por 50"],
    ["Caño 1/2 pulgada", "caño ½", 'CAÑO 1/2"'],
    ["cinta 20 m", "Cinta 20mts.", "cinta 20 metros"],
    ["mecha .8", "mecha 0,8", "mecha ,8"],
    ["llave T 10", "llave t 10"],
  ])("«%s»: the same with other case, accents, spaces or way of writing a measure", (...texts) => {
    expect(new Set(texts.map(likenessKey)).size).toBe(1);
  });

  it.each([
    ["llave T 10", "llave L 10", "llave 10", "llave T10", "llave N 10", "llave 10 L"],
    ["perfil U", "perfil C", "perfil"],
    ["tee H-H", "tee H-M", "tee HH"],
    ["lámpara E 27", "lámpara G 27", "lámpara 27"],
    ["pico", "pica"],
    ["tornillo 8x50", "tornillos 8x50", "torn. 8x50"],
    ["mecha .8", "mecha 8"],
    ["cinta 3M", "cinta 3 m"],
    ["cinta 20 m", "cinta 20 mm", "cinta 20", "cinta 20 x 5", "cinta 20 5"],
    ["candado con llave", "candado sin llave", "candado llave"],
    ["caja para la luz", "caja de luz"],
    ["2+1", "2 1"],
  ])("«%s»: another letter or number is another text", (...texts) => {
    expect(new Set(texts.map(likenessKey)).size).toBe(texts.length);
  });
});
