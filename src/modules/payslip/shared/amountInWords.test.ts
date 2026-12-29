// RF-RS-33: the net in words, as LCT art. 140 g asks for.
import { describe, expect, it } from "vitest";
import { amountInWords } from "./amountInWords";

describe("amountInWords", () => {
  it.each<[number, string]>([
    [0, "Cero pesos con 00/100"],
    [5, "Cero pesos con 05/100"],
    [100, "Un peso con 00/100"],
    [1600, "Dieciséis pesos con 00/100"],
    [2100, "Veintiún pesos con 00/100"],
    [3000, "Treinta pesos con 00/100"],
    [3100, "Treinta y un pesos con 00/100"],
    [10000, "Cien pesos con 00/100"],
    [10100, "Ciento un pesos con 00/100"],
    [50000, "Quinientos pesos con 00/100"],
    [100000, "Mil pesos con 00/100"],
    [100100, "Mil un pesos con 00/100"],
    [2100000, "Veintiún mil pesos con 00/100"],
    [10000000, "Cien mil pesos con 00/100"],
    [100000000, "Un millón de pesos con 00/100"],
    [100000100, "Un millón un pesos con 00/100"],
    [2100000000, "Veintiún millones de pesos con 00/100"],
    [131903164, "Un millón trescientos diecinueve mil treinta y un pesos con 64/100"],
    [
      99999999999,
      "Novecientos noventa y nueve millones novecientos noventa y nueve mil novecientos noventa y nueve pesos con 99/100",
    ],
  ])("RF-RS-33: %d cents", (cents, words) => {
    expect(amountInWords(cents)).toBe(words);
  });

  it.each([-1, 0.5, 100000000000, Number.NaN])("RF-RS-33: refuses %d", (cents) => {
    expect(() => amountInWords(cents)).toThrow(RangeError);
  });
});
