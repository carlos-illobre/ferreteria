// RF-VP-15: which cells of a sheet the eye hides, besides the ones that are only a number.
import { describe, expect, it } from "vitest";
import { hidesDigits } from "./hidesDigits";

describe("hidesDigits", () => {
  it("RF-VP-15: a number, and any text with a price in it", () => {
    expect(hidesDigits("1500", true)).toBe(true);
    const prices = [
      "$ 1.234,50 + IVA",
      "$1.500 / $1.200",
      "$ 5.-",
      "U$D 5",
      "desde € 45",
      "USD 5 el par",
      "5 ars",
    ];
    prices.push(
      "1.234,50 c/u",
      "980,00 + IVA",
      "45 dólares",
      "1.500 pesos",
      "Bonificación 10 %",
      "1 dólar",
      "45 dls",
      "1 peso",
      "de 1.234,50 a 1.300,00",
      "x 12: 11.500,00",
    );
    expect(prices.filter((text) => !hidesDigits(text, false))).toEqual([]);
  });

  it("RF-VP-15: what is no price stays: codes, sizes, quantities and words alike", () => {
    const texts = [
      "0012",
      "SBD 100",
      "Tubo 1/2",
      "10 x 6 u.",
      "Caja 12 c/u",
      "EUROPA 3",
      "Usd",
      "Precio en $",
      "Marsella 5",
    ];
    texts.push(
      "Lista Nº 31 - Diciembre 2026",
      "Pesos y medidas 3",
      "Rosca 1,25 mm",
      "Peso 3 kg",
      "12.500 unidades",
    );
    expect(texts.filter((text) => hidesDigits(text, false))).toEqual([]);
  });
});
