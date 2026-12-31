// RF-VE-16: a measure is the same however it is written.
import { describe, expect, it } from "vitest";
import { type Measure, readMeasures } from "./readMeasures";

const said = (text: string): string =>
  readMeasures(text)
    .measures.map(({ value, kind, isJoined }: Measure) => `${isJoined ? "x" : ""}${value}${kind ?? ""}`)
    .join(" ");

describe("reading measures", () => {
  it.each([
    [["8x50", "8 x 50", "8×50", "8 * 50", "8 por 50", "8 X 50".toLowerCase()], "8 x50"],
    [['1/2"', "1/2 pulgada", "1/2 pulg.", "½", "1/2", "1/2''", "½”"], "0.5inch"],
    [['1 1/2"', "1.1/2", "1-1/2 pulgadas", '1½"'], "1.5inch"],
    [["2,5 mm", "2.5mm", "2,5 mm²", "2.5 mm2"], "2.5length"],
    [["20 m", "20 mts", "20 mts.", "20m", "20 metros", "2000 cm"], "20000length"],
    [["1 kg", "1 kilo", "1000 gr", "1.000 g"], "1000weight"],
    [["4 l", "4 lts", "4 litros", "4000 cc", "4000 ml"], "4000volume"],
    [["60 w", "60 watts"], "60watt"],
    [["220 v", "220volts"], "220volt"],
    [["16 a", "16 amp"], "16ampere"],
    [["n° 120", "nº120", "n 120", "nro. 120", "#120", "no 120", "120"], "120"],
    [["2x16 a", "2 x 16 a"], "2 x16ampere"],
    [["18 mm x 20 m", "18mmx20m"], "18length x20000length"],
    [['8x1 1/2"', "8 x 1 1/2"], "8 x1.5inch"],
    [['1/4" x 2"', '1/4"x2"'], "0.25inch x2inch"],
    [["x 100", "(x100)", "x100"], "100"],
    [["100 un", "100 unid.", "100 u"], "100count"],
    [["0.750 kg", "0,750 kg"], "750weight"],
    [["1.234,5 g"], "1234.5weight"],
    [["1/2 hp"], "0.5horse"],
    [[".8", ",8", "0,8", "0.8"], "0.8"],
    [["8x.5", "8 x ,5", "8 x 0,5"], "8 x0.5"],
    [["torn.8", "mecha, 8"], "8"],
    [["90°", "90º", "90 grados"], "90degree"],
    [["10 piezas", "10 pzas."], "10count"],
  ])("%s", (texts, expected) => {
    for (const text of texts) expect([text, said(text)]).toEqual([text, expected]);
  });

  it.each(["m8", "a300", "sin medida", "8abc", "box", ""])("«%s» has none", (text) => {
    expect(said(text)).toBe("");
  });

  it("the rest of the text stays, with a 0 in the place of each", () => {
    expect(readMeasures("caja 20 m azul").rest.split(/\s+/)).toEqual(["caja", "0", "azul"]);
  });

  it.each([
    ["cinta 3m", true],
    ["cinta 3m.", true],
    ["cinta 3 m", false],
    ["cinta 18 mm x 3m", false],
    ["cinta 5m", false],
  ])("«%s» may say the brand 3M: %s", (text, expected) => {
    expect(readMeasures(text).measures.at(-1)?.isBrand).toBe(expected);
  });

  it("what goes after an «x» is joined only to a number just before", () => {
    const places = readMeasures("8 x 50 (x 100)").measures.map(({ isJoined, isTimes }) => [
      isJoined,
      isTimes,
    ]);
    expect(places).toEqual([
      [false, false],
      [true, true],
      [false, true],
    ]);
  });
});
