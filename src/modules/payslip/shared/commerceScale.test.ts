// RF-RS-20 RF-RS-56: the scale is the circular's: its December column, its May column and what passes in between.
import { describe, expect, it } from "vitest";
import { valueAt } from "./valueAt";
import { categories, fixedSums, scaleMonths } from "./commerceScale";

// The last column of the circular's 21 adult tables: basic pay of May 2027, in pesos.
const may: Record<string, number> = {
  ...{ servicesA: 1378222, servicesB: 1381807, servicesC: 1394369 },
  ...{ officeA: 1391680, officeB: 1397068, officeC: 1402449, officeD: 1418603, officeE: 1432061 },
  ...{ officeF: 1451804, cashierA: 1396165, cashierB: 1402449, cashierC: 1410526 },
  ...{ assistantA: 1396165, assistantB: 1405139, assistantC: 1434754 },
  ...{ specialistA: 1406938, specialistB: 1423088 },
  ...{ salesA: 1396165, salesB: 1423091, salesC: 1432061, salesD: 1451804 },
};

const pesosAt = (id: string, month: string): number =>
  (valueAt(categories.find((one) => one.id === id)?.basic, month)?.value ?? Number.NaN) / 100;

describe("the shop workers' scale", () => {
  it("RF-RS-56: has every adult category once, each with its tasks", () => {
    expect(categories.map(({ id }) => id).toSorted()).toEqual(Object.keys(may).toSorted());
    expect(categories.every(({ tasks, group }) => tasks !== "" && group !== "")).toBe(true);
  });

  it.each(Object.entries(may))("RF-RS-20: %s ends in the basic pay of May 2027", (id, pesos) => {
    expect(pesosAt(id, "2027-05")).toBe(pesos);
  });

  it("RF-RS-20: basic and fixed sum add the same every month, as the circular's total", () => {
    for (const month of scaleMonths) {
      const sums = [fixedSums.raise, fixedSums.recovery].map(
        (sum) => Number(valueAt(sum, month)?.value) / 100,
      );
      expect(sums.reduce((all, sum) => all + sum, pesosAt("salesB", month))).toBe(1423091);
    }
  });

  it("RF-RS-22: it says nothing of a month the circular does not write", () => {
    expect(valueAt(fixedSums.raise, "2026-11")).toBeNull();
    expect(pesosAt("salesB", "2027-06")).toBeNaN();
  });
});
