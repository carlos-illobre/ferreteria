// RF-VE-21: what was said, as the lists write it.
import { describe, expect, it } from "vitest";
import { spokenSearches } from "./spokenSearches";

const first = (said: string): string | undefined => spokenSearches([said])[0];

describe("spokenSearches: what the box shows", () => {
  it.each([
    // Numbers.
    ["disco de ciento quince", "disco 115"],
    ["lija ciento veinte", "lija 120"],
    ["tarugo del diez", "tarugo 10"],
    ["treinta y cinco", "35"],
    ["treinta y", "30 y"],
    ["treinta y veinte", "30 y 20"],
    ["cien", "100"],
    ["caja por cien", "caja x 100"],
    ["doscientas arandelas", "200 arandelas"],
    ["mil", "1000"],
    ["mil quinientos", "1500"],
    ["dos mil veinte", "2020"],
    ["dos mil", "2000"],
    ["código cuatro cero uno cinco", "código 4015"],
    ["cero ocho", "08"],
    ["uno dos", "1 2"],
    // Fractions.
    ["un octavo", "1/8"],
    ["tres cuartos", "3/4"],
    ["caño de media", "caño 1/2"],
    ["cinco dieciseisavos", "5/16"],
    ["cinco dieciséis avos", "5/16"],
    ["1 cuarto", "1/4"],
    ["dos y medio", "2 1/2"],
    ["dos tres cuartos", "2 3/4"],
    ["uno y cuarto", "1 1/4"],
    ["uno y un cuarto", "1 1/4"],
    ["ocho medio", "8 1/2"],
    ["1½", "1 1/2"],
    ["¼ y ¾", "1/4 y 3/4"],
    // Decimals.
    ["dos coma cinco", "2,5"],
    ["cero coma setenta y cinco", "0,75"],
    ["dos punto cero cinco", "2,05"],
    ["2.5", "2,5"],
    ["0,750", "0,750"],
    ["1.500", "1500"],
    ["1.500 watts", "1500 w"],
    ["1.000 cc", "1000 cc"],
    ["12.000.000", "12000000"],
    ["1.234,5 gramos", "1234,5 g"],
    ["0.750 litros", "0,750 l"],
    ["1500w", "1500 w"],
    ["dos coma roja", "2 coma roja"],
    // Measures.
    ["ocho por cincuenta", "8 x 50"],
    ["8x50", "8 x 50"],
    ["8 × 50", "8 x 50"],
    ["ocho equis cincuenta", "8 x 50"],
    ["ocho por media", "8 x 1/2"],
    ["tres y medio por cincuenta", "3 1/2 x 50"],
    ["por metro", "por metro"],
    // Units.
    ["seis pulgadas", '6"'],
    ['6"', '6"'],
    ["media pulgada", "1/2"],
    ["tres cuartos de pulgada", "3/4"],
    ["una pulgada y media", "1 1/2"],
    ["pulgada y cuarto", "1 1/4"],
    ["metro y medio", "1,5 m"],
    ["un litro y medio", "1,5 l"],
    ["un litro y pico", "1 l y pico"],
    ["pulgada y pico", "pulgada y pico"],
    ["medio kilo", "1/2 kg"],
    ["dos y medio milímetros", "2,5 mm"],
    ["dos coma cinco milímetros cuadrados", "2,5 mm"],
    ["dos y un octavo milímetros", "2 1/8 mm"],
    ["doscientos ochenta mililitros", "280 ml"],
    ["280ml", "280 ml"],
    ["doscientos cincuenta centímetros cúbicos", "250 cc"],
    ["veinte metros", "20 m"],
    ["diez centímetros", "10 cm"],
    ["cien gramos", "100 g"],
    ["sesenta watts", "60 w"],
    ["doscientos veinte volts", "220 v"],
    ["diez amperes", "10 a"],
    ["un caballo", "1 hp"],
    ["noventa grados", "90°"],
    // Codes.
    ["eme ocho", "M8"],
    ["pe ve ce", "PVC"],
    ["caño de pe ve ce ciento diez", "caño PVC 110"],
    ["a be ce uno dos tres", "ABC 123"],
    ["A B C 25", "ABC 25"],
    ["tarugo número ocho", "tarugo Nº 8"],
    ["tarugo nro 8", "tarugo Nº 8"],
    ["tarugo Nº 8", "tarugo Nº 8"],
    ["número de serie", "número serie"],
    ["doble ve de cuarenta", "WD 40"],
    ["aceite doble v de 40", "aceite WD 40"],
    ["aceite WD-40", "aceite WD 40"],
    ["WD40", "WD 40"],
    ["perfil doble te", "perfil doble te"],
    ["doble ve", "doble ve"],
    ["bulón M8", "bulón M8"],
    ["cable 2 mm2", "cable 2 mm2"],
    ["ce de erre ocho", "CDR 8"],
    ["ese ge de madera", "ese ge madera"],
    ["pe ce de lata", "PC lata"],
    ["pe ce a medida", "PC a medida"],
    ["te diez", "te 10"],
    ["llave t 10", "llave t 10"],
    ["cinta tres eme azul", "cinta 3M azul"],
    // Words.
    ["Buscá tornillos autoperforantes.", "tornillos autoperforantes"],
    ["¿Un martillo?", "martillo"],
    ["silicona acética", "silicona acética"],
    ["uno", "1"],
  ])("«%s» is «%s»", (said, shown) => {
    expect(first(said)).toBe(shown);
  });
});

describe("spokenSearches: the other ways to write it", () => {
  it.each([
    ["dos y medio", ["2 1/2", "2,5", "2.5"]],
    ["cable dos coma cinco milímetros", ["cable 2,5 mm", "cable 2.5 mm", "cable 2.5"]],
    ["seis pulgadas", ['6"', "6 pulg", "6 pulgadas", "6"]],
    ["media pulgada", ["1/2", "0,5", "0.5", "1/2 pulg", "1/2 pulgadas"]],
    ["eme ocho", ["M8", "M 8"]],
    ["pe ve ce ciento diez", ["PVC 110", "PVC110"]],
    [
      "tarugo número ocho",
      ["tarugo Nº 8", "tarugo N° 8", "tarugo número 8", "tarugo número ocho", "tarugo 8"],
    ],
    // In its name there is no measure.
    ["lima media caña", ["lima 1/2 caña", "lima media caña"]],
    ["llave de paso", ["llave paso", "llave de paso"]],
    // Nobody writes what joins, nor the unit.
    ["disco para metal ciento quince milímetros", ["disco para metal 115 mm", "disco metal 115"]],
    ["ocho por cincuenta", ["8 x 50", "8 50"]],
  ])("«%s»: %j, in this order", (said, some) => {
    expect(spokenSearches([said]).filter((one) => some.includes(one))).toEqual(some);
  });

  it("the likeliest first: every writing of what was understood first, the others as they would be written, and then the rest", () => {
    const all = spokenSearches(["casa de ocho milímetros", "taza de ocho milímetros", "taza de 8 mm"]);
    const places = [
      "casa 8 mm",
      "casa 8 milímetros",
      "taza 8 mm",
      "casa 8",
      "taza 8 milímetros",
      "taza 8",
    ].map((one) => all.indexOf(one));
    expect(places).not.toContain(-1);
    expect(places).toEqual([...places].sort((one, other) => one - other));
    expect(new Set(all).size).toBe(all.length);
  });

  it("nothing said, nothing to search", () => {
    expect(spokenSearches([])).toEqual([]);
    expect(spokenSearches(["", "buscar", "¿?"])).toEqual([]);
  });
});
