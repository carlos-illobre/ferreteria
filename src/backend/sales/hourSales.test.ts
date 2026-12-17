// Cases of the day's sales by hour and its busiest stretch (CU-10, RF-VE-12).
import { describe, expect, it } from "vitest";
import type { DaySale } from "@shared/sales/types";
import { hourSales } from "./hourSales";

const sale = (time: string | null, total: number, change: Partial<DaySale> = {}): DaySale =>
  ({ time, total, returned: 0, voidNote: null, ...change }) as DaySale;

describe("hourSales", () => {
  it("RF-VE-12: every hour from the first sale to the last, the quiet ones at zero", () => {
    const { hours } = hourSales([sale("12:10", 300), sale("09:05", 100), sale("09:40", 50)]);
    expect(hours).toEqual([
      { hour: "9", amount: 150 },
      { hour: "10", amount: 0 },
      { hour: "11", amount: 0 },
      { hour: "12", amount: 300 },
    ]);
  });

  it("RF-VE-12: the three hours with the most sold", () => {
    const sales = [sale("09:00", 500), sale("16:00", 200), sale("17:00", 200), sale("18:00", 200)];
    expect(hourSales(sales).busiest).toBe("16 a 19 h");
  });

  it("RF-VE-12: fewer hours than the stretch make the whole stretch", () => {
    expect(hourSales([sale("10:30", 100)])).toEqual({
      hours: [{ hour: "10", amount: 100 }],
      busiest: "10 a 11 h",
    });
  });

  it("RF-VE-05 RF-VE-08: paper and voided sales are left out; a return lowers its hour", () => {
    const sales = [
      sale(null, 999),
      sale("11:00", 999, { voidNote: "Anulada" }),
      sale("10:00", 400, { returned: 100 }),
    ];
    expect(hourSales(sales).hours).toEqual([{ hour: "10", amount: 300 }]);
  });

  it("RF-VE-12: without sales, no hours", () => {
    expect(hourSales([])).toEqual({ hours: [], busiest: "" });
  });
});
