// ADR-0067 §1, RNF-30: the patterns of the recipes: gaps in a text, without cutting words nor numbers, and never slow.
import { describe, expect, it } from "vitest";
import { gapNames, patternTokens } from "./pattern";
import { matchPattern } from "./matchPattern";

const gap = (pattern: string, text: string, isWhole = false): string | undefined => {
  const found = matchPattern(pattern, text, isWhole);
  return found ? [...found.gaps.values()].join("|") : undefined;
};

describe("matchPattern (ADR-0067 §1)", () => {
  it.each([
    ["x {u:integer}", "Cinta X 12", "12"],
    ["x {u:integer}", "Cinta x 12mm", undefined],
    ["x {u:integer} u", "Cinta x 12 unidades", undefined],
    ["x {u:integer} u{*}", "Cinta x 12 unidades", "12"],
    ["x {u:integer}", "Broca x 1/2", undefined],
    ["x{u:integer}", "Tornillo m6x12", undefined],
    ["{u:integer}", "1,5 m de 120", "120"],
    ["iva", "privado", undefined],
    ["{d:chain}%", "Bulones dto 10+5%", "10+5"],
    ["hasta {f:date}", "válido HASTA 30/09/2026.", "30/09/2026"],
    ["marca: {m:text} - {*}", "Marca: Ácme Sur - 2026", "Ácme Sur"],
    ["marca: {m:text}", "Marca:   Ácme  Sur ", "Ácme Sur"],
    ["marca:{m:text}", "marca:", undefined],
    ["{a:word} {b:word}", "uno dos", "uno|dos"],
    ["{p:number}", "sin", undefined],
  ])("RF-LP-13: «%s» in «%s» takes %s", (pattern, text, taken) => {
    expect(gap(pattern, text)).toBe(taken);
  });

  it.each([
    ["{a:integer}{words}x {b:integer}{words}", "10 tiras x 5 unid.", "10|5"],
    ["{a:integer}{words}", "24 blisters", "24"],
    ["{a:integer}{words}", "24 blisters de 3", undefined],
    ["{words}{a:integer}", "caja 24 de 3", undefined],
    ["dto", "dto 5", undefined],
  ])("RF-IN-09: «%s» is all of «%s»: %s", (pattern, text, taken) => {
    expect(gap(pattern, text, true)).toBe(taken);
  });

  it("ADR-0067 §1: says where it was, in the text as written", () => {
    expect(matchPattern("( dto{*})", "Mecha 6 mm (Dto. 10) x")).toMatchObject({
      start: 11,
      text: "(Dto. 10)",
      end: 20,
    });
  });

  it("ADR-0067 §1: a sign of two units keeps its place", () => {
    expect(matchPattern("oferta {n:integer}", "🔥 Ofertá 12")).toMatchObject({ start: 3, text: "Ofertá 12" });
  });

  it.each([
    ["{x:numero}", /no existe/],
    ["{x:}", /no existe/],
    ["a } b", /llave/],
    ["{a:word} {a:word}", /repite/],
    [" ", /vacío/],
  ])("ADR-0067 §1: «%s» is a mistake that says why", (pattern, message) => {
    expect(() => matchPattern(pattern, "1")).toThrow(message);
  });

  it("RNF-30: the patterns kept in memory have a limit", () => {
    for (let at = 0; at < 5001; at += 1) patternTokens(`p${at}`);
    expect(gapNames(patternTokens("p0 {n:integer}"))).toEqual(["n"]);
  });

  it("RNF-30: a pattern made to hang costs at most its pieces times the letters", () => {
    const started = performance.now();
    const patterns = [
      "{*}a{*}a{*}a{*}a{*}a{*}b",
      "{x:text}a{y:text}a{z:text}a{w:text}b",
      "{words}a{words}a{words}b",
    ];
    for (const pattern of patterns)
      for (const text of ["a".repeat(500), "a ".repeat(250), "1 a".repeat(160)]) {
        expect(matchPattern(pattern, text)).toBeNull();
        expect(matchPattern(pattern, text, true)).toBeNull();
      }
    // Without remembering it would take centuries; the margin is for a loaded machine.
    expect(performance.now() - started).toBeLessThan(5000);
  });
});
