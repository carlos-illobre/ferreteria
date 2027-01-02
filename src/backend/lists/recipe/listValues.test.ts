// RF-LP-11 RF-LP-16 RF-IN-09, ADR-0067 §1: amounts, percentages, days, units and packs as the lists write them. What may be two
// numbers is not read: a wrong price is worse.
import { describe, expect, it } from "vitest";
import { listDay } from "./listDay";
import { packFromPrices } from "./packFromPrices";
import { amountOrNull, currencyOf, readAmount } from "./readAmount";
import { readPercent } from "./readPercent";
import { saleUnitIn } from "./saleUnitIn";

describe("amounts", () => {
  it.each([
    ["$ 1.234,50", "auto", 1234.5, "ARS"],
    ["1,234.50", "auto", 1234.5, null],
    ["U$S 12.5", "auto", 12.5, "USD"],
    ["12,50 USD", "auto", 12.5, "USD"],
    ["€ 3", "auto", 3, "EUR"],
    ["1.234", ",", 1234, null],
    ["3,700", ".", 3700, null],
    ["0.125", ",", 0.125, null],
    ["$1500.-", ",", 1500, "ARS"],
    [12.5, "auto", 12.5, null],
  ] as const)("RF-LP-12: %s, with «%s», is %s %s", (...[cell, decimal, value, currency]) => {
    expect(readAmount(cell, decimal)).toEqual({ value, currency });
  });

  it.each([
    ["1.234", "auto", /puede ser 1234 o 1.234/],
    // Somebody else's thousands: 3.7 pesos would be a wrong price.
    ["$ 3,700", ",", /puede ser/],
    ["consultar", ",", /no es un número/],
    ["12 x 3", ",", /no es un número/],
    ["", ",", /no es un número/],
  ] as const)("RF-LP-01: «%s», with «%s», is not read", (cell, decimal, message) => {
    expect(() => readAmount(cell, decimal)).toThrow(message);
    expect(amountOrNull(cell, decimal)).toBeNull();
  });

  it("RF-LP-12: a cell that only names a currency", () => {
    expect(["Dólares", "$", "EUR", "unidad", null].map(currencyOf)).toEqual([
      "USD",
      "ARS",
      "EUR",
      null,
      null,
    ]);
  });
});

it.each([
  ["21 %", undefined, 21],
  ["10,5", undefined, 10.5],
  [0.105, undefined, 10.5],
  [21, undefined, 21],
  [0.5, "percent", 0.5],
  [1, "fraction", 100],
] as const)("RF-LP-05: %s as %s is %s %%", (cell, as, percent) => {
  expect(readPercent(cell, as)).toBe(percent);
});

it("RF-LP-05: what is no percentage is not read", () => {
  expect(() => readPercent(210)).toThrow(/no es un porcentaje/);
  expect(() => readPercent("neto")).toThrow(/no es un número/);
});

it.each([
  ["1/9/26", "2026-09-01"],
  ["01-09-2026", "2026-09-01"],
  ["2026-09-01", "2026-09-01"],
  [46266, "2026-09-01"],
  ["31/2/2026", null],
  ["30/09", null],
  ["a/b/c", null],
  [12, null],
])("RF-LP-16: %s is the day %s", (cell, day) => {
  expect(listDay(cell)).toBe(day);
});

it("RF-LP-11: the unit a price is for", () => {
  expect(["Mts.", "KILO", "lt", "unidad", null].map(saleUnitIn)).toEqual(["m", "kg", "l", null, null]);
});

it("RF-IN-09: how many a pack brings, from its price and each one's", () => {
  // 5000 and 5001 fit the rounded price: the roundest.
  expect(packFromPrices(981_263_500, 196_300)).toBe(5000);
  expect(packFromPrices(1_000_000, 20_000)).toBe(50);
  expect(packFromPrices(20_000, 20_000)).toBeNull();
  // Two prices that do not go together, and none.
  expect(packFromPrices(25_000, 20_000)).toBeNull();
  expect(packFromPrices(0, 20_000)).toBeNull();
});
