// RF-RS-04 RF-RS-14 RF-RS-16 RF-RS-17: what is paid in an ordinary month, each concept against a sum done by hand.
import { describe, expect, it } from "vitest";
import { paidConcepts, paidValues } from "./commerceConcepts";
import { categoryOf, centsOf, linesOf } from "./commerceMonth";
import type { Concept, DatedValue, Values } from "./monthTypes";
import { publishedCases } from "./publishedCases";

const paidIn = (name: string): Record<string, number> => {
  const lines = publishedCases.find((one) => one.name.startsWith(name))?.lines ?? [];
  const paid = lines.filter(({ kind }) => kind === "taxable" || kind === "nonTaxable");
  return Object.fromEntries(paid.map(({ id, cents }) => [id, cents]));
};

describe("calculate: an ordinary month", () => {
  it("RF-RS-14: is the one worked by hand", () => {
    const { raise, raiseSeniority, raiseAttendance, ...rest } = paidIn("by hand");
    expect(centsOf()).toEqual({
      ...{ ...rest, fixedSum: raise, fixedSeniority: raiseSeniority, fixedAttendance: raiseAttendance },
    });
  });

  it("RF-RS-14 RF-RS-23: is the published model, with its second sum added only as data", () => {
    const recovery = paidConcepts()
      .filter(({ id }) => id.startsWith("fixed") && id !== "fixedAbsence")
      .map((one): Concept => {
        const base = one.base
          .filter((id) => id !== "fixedAbsence")
          .map((id) => id.replace("fixed", "recovery"));
        const form = one.form.type === "monthly" ? { ...one.form, value: "recoverySum" } : one.form;
        return { ...one, id: one.id.replace("fixed", "recovery"), base, form };
      });
    const may = (value: number): DatedValue[] => [{ from: "2026-05", until: "2026-05", value, source: "" }];
    const values: Values = {
      // The same rates and divisors, in that month.
      ...Object.fromEntries(
        Object.entries(paidValues(categoryOf("officeA"))).map(([id, [first]]) => [
          id,
          may(Number(first?.value)),
        ]),
      ),
      ...{ basic: may(110812200), fixedSum: may(10000000), recoverySum: may(2000000) },
    };
    const cents = centsOf({
      ...{ month: "2026-05", values, concepts: [...paidConcepts(), ...recovery] },
      employment: { seniorityFrom: "2016-05-01", startedOn: "2016-05-01" },
    });
    const { raise, raiseSeniority, raiseAttendance, recovery: sum, ...rest } = paidIn("Ignacio");
    expect(cents).toEqual({
      ...{ ...rest, fixedSum: raise, fixedSeniority: raiseSeniority, fixedAttendance: raiseAttendance },
      recoverySum: sum,
    });
  });

  it("RF-RS-16: each line says its base, its share and where its value comes from", () => {
    expect(linesOf().find(({ id }) => id === "seniority")).toMatchObject({
      ...{ name: "Antigüedad", base: 132309100, part: 500, whole: 10000 },
      source: expect.stringContaining("faecys.org.ar"),
    });
    expect(linesOf().find(({ id }) => id === "attendance")).toMatchObject({
      part: 1,
      whole: 12,
      source: null,
    });
  });

  it("RF-RS-14: in the first year there is no seniority line, and the sum that ends in May has none either", () => {
    expect(centsOf({ employment: { seniorityFrom: "2026-01-10" } })).not.toHaveProperty("seniority");
    expect(Object.keys(centsOf({ month: "2027-05" }))).toEqual(["basic", "seniority", "attendance"]);
  });
});

describe("calculate: what happened in the month", () => {
  it("RF-RS-14: one absence takes a thirtieth of both sums and keeps the attendance pay", () => {
    expect(centsOf({ news: { absences: 1 } })).toMatchObject({
      // (1.323.091,00 + 66.154,55) ÷ 30, and what is left ÷ 12.
      ...{ absence: -4630819, attendance: 11191145 },
      // (100.000 + 5.000) ÷ 30, and what is left ÷ 12.
      ...{ fixedAbsence: -350000, fixedAttendance: 845833 },
    });
  });

  it("RF-RS-14: two absences also lose the attendance pay (CCT 130/75 art. 40)", () => {
    const cents = centsOf({ news: { absences: 2 } });
    expect(cents).toMatchObject({ absence: -9261637, fixedAbsence: -700000 });
    expect(cents).not.toHaveProperty("attendance");
    expect(cents).not.toHaveProperty("fixedAttendance");
  });

  it("RF-RS-60: the accountant may say an absence leaves the fixed sum alone", () => {
    const cents = centsOf({ news: { absences: 1 }, choices: { absenceLowersFixedSum: false } });
    expect(cents).not.toHaveProperty("fixedAbsence");
    expect(cents).toMatchObject({ fixedAttendance: 875000 });
  });

  it("RF-RS-14: extra time is the month's usual pay ÷ 200 an hour, with half or all of it on top (LCT art. 201)", () => {
    // Usual pay: 1.323.091 + 66.154,55 + 100.000 + 5.000 = 1.494.245,55; an hour, 7.471,22775.
    const cents = centsOf({ news: { extraMinutes50: 360, extraMinutes100: 90 } });
    expect(cents).toMatchObject({ extra50: 6724105, extra100: 2241368 });
    // (1.389.245,55 + 67.241,05 + 22.413,68) ÷ 12.
    expect(cents).toMatchObject({ attendance: 12324169 });
  });

  it("RF-RS-60: the accountant may leave the extra time out of the attendance pay", () => {
    const asked = { news: { extraMinutes50: 360 }, choices: { attendanceCountsExtras: false } };
    expect(centsOf(asked)).toMatchObject({ extra50: 6724105, attendance: 11577046 });
  });

  it("RF-RS-14: a holiday worked pays one more day, a twenty-fifth (LCT arts. 155, 166 and 169)", () => {
    expect(centsOf({ news: { holidays: 1 } })).toMatchObject({ holiday: 5976982 });
  });

  it("RF-RS-14: an absence does not make the extra hours cheaper", () => {
    expect(centsOf({ news: { absences: 1, extraMinutes50: 360 } })).toMatchObject({ extra50: 6724105 });
  });
});
