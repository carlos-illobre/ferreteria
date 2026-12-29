// RF-RS-04 RF-RS-64: what the agreement pays for some tasks is asked, never left out in silence (CCT 130/75 arts. 23, 30, 36).
import { describe, expect, it } from "vitest";
import { calculate } from "./calculate";
import { paidConcepts } from "./commerceConcepts";
import { dueConcepts } from "./commerceDues";
import { type Asked, categoryOf, inventedValue, receiptOf } from "./commerceMonth";
import type { WorkedLine } from "./monthTypes";
import { totalsOf } from "./totalsOf";

const linesOf = (asked: Asked): WorkedLine[] => calculate(receiptOf(asked)).lines as WorkedLine[];
const centsIn = (id: string, asked: Asked): number | undefined =>
  linesOf(asked).find((line) => line.id === id)?.cents;

describe("what nobody chose", () => {
  it("RF-RS-60: does not compile: the choices are always given, never taken for granted", () => {
    const category = categoryOf();
    const tasks = { collectsMoney: false, dressesWindows: false, drivesFar: false };
    // @ts-expect-error -- without choices
    expect(() => paidConcepts({ category, tasks, agreedKind: null })).toThrow(TypeError);
    // @ts-expect-error -- without choices
    expect(() => dueConcepts([])).toThrow(TypeError);
  });
});

describe("the agreement's special tasks", () => {
  it("RF-RS-04: a question nobody answered is what is missing", () => {
    const tasks = { collectsMoney: null, dressesWindows: null, drivesFar: null };
    expect(calculate(receiptOf({ tasks })).missing).toEqual(["dressesWindows", "drivesFar", "collectsMoney"]);
  });

  it("RF-RS-64: every cashier is paid for the cash they may have to put back, and its amount is asked", () => {
    for (const category of ["cashierA", "cashierB", "cashierC"]) {
      expect(calculate(receiptOf({ category })).missing).toEqual(["cashShortage"]);
    }
    expect(calculate(receiptOf({ tasks: { collectsMoney: true } })).missing).toEqual(["cashShortage"]);
  });

  it("RF-RS-64: that amount is paid whole: no deduction nor contribution counts it (art. 30)", () => {
    const paying = (cents: number): Asked => ({
      ...{ category: "cashierA", values: { cashShortage: inventedValue(cents) } },
    });
    const [without, withIt] = [totalsOf(linesOf(paying(0))), totalsOf(linesOf(paying(4_000_000)))];
    expect(withIt.net - without.net).toBe(4_000_000);
    expect(withIt.employer).toBe(without.employer);
  });

  it("RF-RS-60: it has no attendance, unless the accountant says so; then its twelfth pays nothing either", () => {
    const paid: Asked = {
      tasks: { collectsMoney: true },
      values: { cashShortage: inventedValue(1_200_000) },
    };
    expect(centsIn("cashAttendance", paid)).toBeUndefined();
    const counted: Asked = { ...paid, choices: { attendanceCountsCash: true } };
    expect(centsIn("cashAttendance", counted)).toBe(100_000);
    expect(totalsOf(linesOf(counted)).net).toBe(totalsOf(linesOf(paid)).net + 100_000);
    expect(centsIn("cashAttendance", { ...counted, news: { absences: 2 } })).toBeUndefined();
  });

  it("RF-RS-64: dressing windows pays the circular's amount of the month, with its attendance (art. 23)", () => {
    const asked: Asked = { tasks: { dressesWindows: true } };
    expect(centsIn("windows", asked)).toBe(5067440);
    expect(centsIn("windows", { ...asked, month: "2027-02" })).toBe(5220640);
    // (1.389.245,55 + 50.674,40) ÷ 12.
    expect(centsIn("attendance", asked)).toBe(11999333);
  });

  it("RF-RS-64: long distances are paid by the kilometre, an amount asked each month (art. 36)", () => {
    expect(calculate(receiptOf({ tasks: { drivesFar: true } })).missing).toEqual(["driving"]);
    const asked: Asked = {
      ...{ tasks: { drivesFar: true }, news: { extraMinutes50: 60 } },
      values: { driving: inventedValue(6_000_000) },
    };
    // Its own twelfth, apart: the kilometres already make up for extra hours, so an hour's pay does not have them.
    expect(centsIn("drivingAttendance", asked)).toBe(500_000);
    expect(centsIn("extra50", asked)).toBe(
      centsIn("extra50", { ...asked, values: { driving: inventedValue(0) } }),
    );
  });
});
