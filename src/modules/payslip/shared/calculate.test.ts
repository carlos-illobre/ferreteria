// RF-RS-14 RF-RS-16 RF-RS-60: what happened in the month and how it is counted, each concept against a sum done by hand.
import { describe, expect, it } from "vitest";
import { centsOf, linesOf } from "./commerceMonth";

describe("calculate: an ordinary month", () => {
  it("RF-RS-16: each line says its base, its share and where its value comes from", () => {
    expect(linesOf().find(({ id }) => id === "seniority")).toMatchObject({
      ...{ name: "Antigüedad", base: 132309100, part: 500, whole: 10000 },
      source: expect.stringContaining("faecys.org.ar") as string,
    });
    expect(linesOf().find(({ id }) => id === "attendance")).toMatchObject({
      part: 1,
      whole: 12,
      source: null,
    });
  });

  it("RF-RS-14: the two sums of the agreement go apart, with the names it orders (26/03/2026, clause 3)", () => {
    const names = linesOf()
      .filter(({ kind }) => kind === "nonTaxable")
      .map(({ name }) => name);
    const [raise, recovery] = [
      "Incremento No Remunerativo - Acuerdo Abril 2026",
      "Recomposición No Remunerativo - Acuerdo Abril 2026",
    ];
    expect(names).toEqual([
      ...[raise, `Antigüedad - ${raise}`, `Presentismo - ${raise}`],
      ...[recovery, `Antigüedad - ${recovery}`, `Presentismo - ${recovery}`],
    ]);
  });

  it("RF-RS-14: in the first year there is no seniority line, and the sums that end in May have none either", () => {
    expect(centsOf({ employment: { seniorityFrom: "2026-01-10" } })).not.toHaveProperty("seniority");
    expect(Object.keys(centsOf({ month: "2027-05" }))).toEqual(["basic", "seniority", "attendance"]);
  });
});

// The usual pay: 1.323.091,00 + 66.154,55 + 115.770,46 = 1.505.016,01; the sums, 113.750,00.
describe("calculate: what happened in the month", () => {
  it("RF-RS-14: one absence takes a thirtieth of the pay and of the sums, and keeps the attendance pay", () => {
    expect(centsOf({ news: { absences: 1 } })).toMatchObject({
      ...{ absence: -5016720, attendance: 11577046, absenceFixed: -379167, raiseAttendance: 700000 },
    });
  });

  it("RF-RS-14: two absences also lose the attendance pay (CCT 130/75 art. 40)", () => {
    const cents = centsOf({ news: { absences: 2 } });
    // Over 1.389.245,55 and 105.000,00.
    expect(cents).toMatchObject({ absence: -9261637, absenceFixed: -700000 });
    expect(Object.keys(cents).filter((id) => /attendance/i.test(id))).toEqual([]);
  });

  it("RF-RS-60: the accountant may say an absence leaves the sums alone", () => {
    const cents = centsOf({ news: { absences: 1 }, choices: { absenceLowersFixedSum: false } });
    expect(cents).not.toHaveProperty("absenceFixed");
    expect(cents).toMatchObject({ absence: -5016720, raise: 8000000 });
  });

  it("RF-RS-14: extra time is the usual pay ÷ 200 an hour, with half or all of it on top; on the sums, apart", () => {
    const news = { extraMinutes50: 360, extraMinutes100: 90 };
    expect(centsOf({ news })).toMatchObject({
      ...{ extra50: 6772572, extra50Fixed: 511875 },
      ...{ extra100: 2257524, extra100Fixed: 170625 },
    });
    // An absence does not make them cheaper.
    expect(centsOf({ news: { ...news, absences: 1 } })).toMatchObject({ extra50: 6772572 });
  });

  it("RF-RS-60: or all of it in the line that pays contributions", () => {
    const cents = centsOf({ news: { extraMinutes50: 360 }, choices: { extrasOnFixedSum: "taxable" } });
    expect(cents).toMatchObject({ extra50: 7284447 });
    expect(cents).not.toHaveProperty("extra50Fixed");
  });

  it("RF-RS-60: or without the attendance pay in the hour", () => {
    const asked = { news: { extraMinutes50: 360 }, choices: { attendanceCountsExtras: false } };
    expect(centsOf(asked)).toMatchObject({ extra50: 6251605, extra50Fixed: 472500 });
  });

  it("RF-RS-14: a holiday worked pays one more day, a twenty-fifth (LCT arts. 155, 166 and 169)", () => {
    expect(centsOf({ news: { holidays: 1 } })).toMatchObject({ holiday: 6020064, holidayFixed: 455000 });
  });

  it("RF-RS-60: a holiday at home changes a thirtieth for a twenty-fifth, or nothing", () => {
    const news = { holidaysOff: 1 };
    expect(centsOf({ news })).toMatchObject({ holidayOff: -5016720, holidayOffPaid: 6020064 });
    expect(centsOf({ news, choices: { holidayOff: "nothing" } })).toEqual(centsOf());
  });
});
