// How the notices name a line and the provisional product's name (CU-13, RF-CO-08).
import { describe, expect, it } from "vitest";
import { lineName, provisionalName } from "./lineNames";

describe("lineName", () => {
  it.each([
    ["CU-13: a product by its first word", 'Llave ajustable profesional 6"', null, "llave", true],
    ["CU-13: a masculine one", "Tornillo autoperforante 8x1", null, "tornillo", false],
    ["CU-13: one ending in -a", "Cinta aisladora 20 m", "3M", "cinta", true],
    ["CU-13: one ending in -ión", "Unión doble 1/2", null, "unión", true],
    [
      "CU-13: a brand first keeps its case and is masculine",
      "Suprabond transparente 100 ml",
      "Suprabond",
      "Suprabond",
      false,
    ],
    ["CU-13: an empty name", "  ", null, "", false],
  ])("%s", (...[, name, brand, shortName, isFeminine]) => {
    expect(lineName(name, brand)).toEqual({ shortName, isFeminine });
  });
});

describe("provisionalName", () => {
  it.each([
    [
      "RF-CO-08: printed in capitals, in sentence case, spaces tidied",
      '  PINZA  PICO LORO 10" ',
      'Pinza pico loro 10"',
    ],
    ["RF-CO-08: with small letters, as read", "llave térmica 2x16 A", "Llave térmica 2x16 A"],
  ])("%s", (_, read, name) => {
    expect(provisionalName(read)).toBe(name);
  });
});
