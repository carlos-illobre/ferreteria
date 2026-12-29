// RF-RS-20 to RF-RS-22 RF-RS-63: a pay scale is added whole, and never over a month already issued.
import { describe, expect, it } from "vitest";
import type { MonthNews } from "../shared/monthTypes";
import { factoryScale } from "../shared/scaleContent";
import { inWrite, payrollDb, refusal } from "./payrollFixtures";
import { saveScale } from "./saveScale";
import { settledMonthOf } from "./settledMonthOf";

const news: MonthNews = {
  ...{
    absences: 0,
    extraMinutes50: 0,
    extraMinutes100: 0,
    minutesAboveDay: 0,
    holidays: 0,
    holidaysOff: 0,
    vacationDays: 0,
  },
};

describe("a pay scale", () => {
  const save = (db: Awaited<ReturnType<typeof payrollDb>>, content: unknown, seen: number | null = null) =>
    inWrite(db, (write) => saveScale(write, { seen, content }, { openFrom: null }));

  it("RF-RS-22: a new one is added whole, from the one someone saw", async () => {
    const db = await payrollDb({ isSettled: true });
    const next = { ...factoryScale, name: "Acuerdo inventado", from: "2027-06" };
    expect(await refusal(save(db, next))).toBe("409 payslip_changed");
    expect(await save(db, next, 1)).toBe(2);
    const june = await settledMonthOf(db, "ana", { month: "2027-06", news });
    expect(june.pending.map(({ setting }) => setting)).not.toContain("scale");
  });

  it("RF-RS-63: one that reaches a month already issued is refused (auditor G5)", async () => {
    const db = await payrollDb({ isSettled: true });
    const later = { ...factoryScale, from: "2027-02" };
    const saveOpen = (content: unknown): Promise<number> =>
      inWrite(db, (write) => saveScale(write, { seen: 1, content }, { openFrom: "2027-02" }));
    expect(await refusal(saveOpen(factoryScale))).toBe("409 payslip_month_issued");
    expect(await saveOpen(later)).toBe(2);
  });

  it("RNF-30: refuses one that is not whole", async () => {
    const db = await payrollDb();
    expect(await refusal(save(db, { ...factoryScale, raise: [] }))).toBe("400 payslip_invalid_value");
  });
});
