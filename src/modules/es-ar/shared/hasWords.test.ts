// Every typed word is somewhere in the text, accents and case aside (CU-06: product search).
import { describe, expect, it } from "vitest";
import { hasWords } from "./hasWords";

const name = 'Llave francesa 12"';

describe("hasWords", () => {
  it("CU-06: every word, in any order, case and accents aside", () => {
    expect(hasWords(name, "12 LLAVE")).toBe(true);
    expect(hasWords("Ácido acético", "acido acetico")).toBe(true);
  });

  it("CU-06: a word that is not there does not match", () => {
    expect(hasWords(name, "llave inglesa")).toBe(false);
  });

  it("CU-06: an empty query matches everything", () => {
    expect(hasWords(name, "   ")).toBe(true);
  });

  it("CU-06: the query may come already split and folded", () => {
    expect(hasWords(name, ["francesa", "12"])).toBe(true);
    expect(hasWords(name, ["inglesa"])).toBe(false);
  });
});
