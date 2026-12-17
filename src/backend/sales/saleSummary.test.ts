// Cases of a sale's one-line summary (CU-10, RF-VE-12).
import { describe, expect, it } from "vitest";
import type { DaySaleItem } from "@shared/sales/types";
import { saleSummary } from "./saleSummary";

const item = (name: string, quantity: number, unit: DaySaleItem["unit"] = null): DaySaleItem => ({
  lineId: name,
  name,
  quantity,
  unit,
});

describe("saleSummary", () => {
  it.each([
    ["RF-VE-12: one unit says only the name", [item("Llave", 1)], "Llave"],
    ["RF-VE-12: units by the unit", [item("Disco", 10)], "Disco · 10 un."],
    ["RF-VE-07: a fraction in its unit, with a comma", [item("Cable", 2.5, "m")], "Cable · 2,5 m"],
    [
      "RF-VE-12: how many more products",
      [item("Cable", 25, "m"), item("Cemento", 4)],
      "Cable · 25 m · y 1 más",
    ],
    ["RF-VE-12: no products, nothing", [], ""],
  ])("%s", (_, items, expected) => {
    expect(saleSummary(items)).toBe(expected);
  });
});
