// RF-RS-04 RF-RS-05 RF-RS-15 (S14 CTA-1): the yearly bonus, vacations and the final settlement wait for the accountant's amount, and what is
// taxable pays its deductions and contributions, the bonus under half of each limit (Decreto 433/94, point 2 on art. 9; Ley 27.541 art. 22).
import { describe, expect, it } from "vitest";
import { askedAmounts, askedNews } from "./askedMonth";
import { calculate } from "./calculate";
import { inventedValue } from "./commerceMonth";
import type { MonthFacts, WorkedLine } from "./monthTypes";
import type { PayrollRecord } from "./settledRows";
import { noNews, pendingOf, recordWith, rowOf, settle, settleWith, totalsIn } from "./settledFixtures";
import { type MonthAmounts, settleMonth } from "./settleMonth";
import { semesterDays } from "./semesterDays";

const asked = (record: PayrollRecord, month: string, vacationDays = 0): MonthFacts =>
  settleMonth(record, { month, news: { ...noNews, vacationDays } }).facts;
const missingIn = (facts: MonthFacts): string[] => calculate(facts).missing ?? [];
const leaving = (leftOn: string): PayrollRecord => {
  const record = recordWith();
  return { ...record, employee: { ...record.employee, leftOn } };
};
const linesWith = (facts: MonthFacts): WorkedLine[] => calculate(facts).lines as WorkedLine[];
const lineOf = (facts: MonthFacts, id: string): WorkedLine =>
  linesWith(facts).find((line) => line.id === id) as WorkedLine;
const december = (amounts: MonthAmounts, record = recordWith()): MonthFacts =>
  settleWith(record, { amounts }).facts;

describe("when each one is waited for", () => {
  it("RF-RS-15: the yearly bonus, in June and December, until its amount or «No corresponde» is written", () => {
    expect(missingIn(asked(recordWith(), "2026-12"))).toEqual(["bonus"]);
    expect(missingIn(asked(recordWith(), "2027-01"))).not.toContain("bonus");
    expect(missingIn(asked(recordWith(), "2027-06"))).toContain("bonus");
    expect(missingIn(december({ bonus: 0 }))).toEqual([]);
  });

  it("RF-RS-05 CU-26: the final settlement, in the month somebody leaves, in its two amounts", () => {
    expect(missingIn(asked(leaving("2027-01-20"), "2027-01"))).toEqual(["finalPay", "finalPayFree"]);
    expect(missingIn(asked(leaving("2027-01-20"), "2026-12"))).toEqual(["bonus"]);
    expect(missingIn(asked(leaving("2026-12-20"), "2026-12"))).toEqual(["bonus", "finalPay", "finalPayFree"]);
  });

  it("RF-RS-13 RF-RS-15: vacations are asked every month, and with some days they wait for their pay", () => {
    const facts = asked(recordWith(), "2027-01", 14);
    expect(askedNews(facts)).toContain("vacationDays");
    expect(missingIn(facts)).toEqual(["vacation"]);
    expect(askedAmounts(facts, { amounts: {}, missing: ["vacation"] })).toEqual(["vacation"]);
  });

  it("RF-RS-65: more days of vacation than the month has, or with the ones missed, cannot be", () => {
    const problemsWith = (news: object): string[] =>
      calculate(settleMonth(recordWith(), { month: "2027-01", news: { ...noNews, ...news } }).facts)
        .problems ?? [];
    expect(problemsWith({ vacationDays: 32 })).toEqual(["news"]);
    expect(problemsWith({ vacationDays: 30, absences: 2 })).toEqual(["news"]);
    // A holiday at home falls inside them.
    expect(problemsWith({ vacationDays: 31, holidaysOff: 1 })).toEqual([]);
  });

  it("RF-RS-04: an amount of a month that no longer has it is asked to be taken off", () => {
    const { facts } = settleMonth(recordWith(), {
      ...{ month: "2027-01", news: noNews, amounts: { bonus: 100, vacation: 0 } },
    });
    expect(calculate(facts).problems).toEqual(["amounts"]);
    expect(askedAmounts(facts, { amounts: { bonus: 100, vacation: 0 }, missing: [] })).toEqual(["bonus"]);
  });
});

describe("what it pays", () => {
  it("RF-RS-15: the bonus joins the salary in every deduction and contribution, by hand", () => {
    const facts = december({ bonus: 75_000_000 });
    // 1.505.016,01 + 750.000 = 2.255.016,01; with what pays no contributions, 2.368.766,01.
    expect(lineOf(facts, "pension")).toMatchObject({ base: 225_501_601, cents: 24_805_176 });
    expect(lineOf(facts, "pami").cents).toBe(6_765_048);
    expect(lineOf(facts, "health")).toMatchObject({ base: 236_876_601, cents: 7_106_298 });
    expect(lineOf(facts, "union").cents).toBe(4_737_532);
    // Off the business's base: 7.003,68 and 10.000 of the month, and 3.501,84 of the bonus.
    expect(lineOf(facts, "socialSecurity").base).toBe(225_501_601 - 700_368 - 1_000_000 - 350_184);
    expect(lineOf(facts, "employerHealth").base).toBe(236_876_601);
    // Neither the attendance nor what is by employee changes.
    expect(lineOf(facts, "attendance").cents).toBe(lineOf(settle(recordWith()).facts, "attendance").cents);
  });

  it("RF-RS-15: over half of the greatest base it pays on that half, whatever the salary leaves free", () => {
    const facts = december({ bonus: 300_000_000 });
    // 4.967.183,95 ÷ 2.
    expect(lineOf(facts, "pension").base).toBe(150_501_601 + 248_359_198);
    const together = december({ bonus: 300_000_000 }, recordWith([rowOf("choice.isBonusApart", false)]));
    expect(lineOf(together, "pension").base).toBe(450_501_601);
  });

  it("RF-RS-22: near its own half limit the bases have to be confirmed, also when the whole pay is far from the month's", () => {
    const record = recordWith([], ["bases"]);
    expect(pendingOf(record)).toEqual([]);
    const pendingWith = (bonus: number): string[] =>
      settleWith(record, { amounts: { bonus } }).pending.map(({ setting }) => setting);
    expect(pendingWith(75_000_000)).toEqual([]);
    expect(pendingWith(240_000_000)).toEqual(["bases"]);
  });

  it("RF-RS-22: before the bonus is written, what the month alone needs is already asked", () => {
    const pay = rowOf("agreedPay", { as: "gross", cents: 480_000_000 });
    const record = recordWith([pay, rowOf("agreedKind", { kind: "onAccount" })], ["bases"]);
    const { pending } = settleMonth(record, { month: "2026-12", news: noNews });
    expect(pending.map(({ setting }) => setting)).toEqual(["bases"]);
  });

  it("RF-RS-05: of the final settlement, one part pays contributions, by the days of the half-year; the other, nothing", () => {
    const { facts } = settleMonth(leaving("2027-02-15"), {
      ...{ month: "2027-02", news: noNews, amounts: { finalPay: 100_000_000, finalPayFree: 50_000_000 } },
    });
    const values = {
      ...facts.values,
      leastBase: inventedValue(100),
      greatestBase: inventedValue(496_718_395),
    };
    const known = { ...facts, values };
    const without = {
      ...known,
      values: { ...values, finalPay: inventedValue(0), finalPayFree: inventedValue(0) },
    };
    expect(semesterDays(known)).toBe(45);
    // 4.967.183,95 ÷ 2 × 45 ÷ 180.
    expect(lineOf(known, "pension").base - lineOf(without, "pension").base).toBe(62_089_799);
    expect(lineOf(known, "union").base - lineOf(without, "union").base).toBe(100_000_000);
    // 7.003,68 ÷ 2 × 45 ÷ 180.
    const social = lineOf(known, "socialSecurity").base - lineOf(without, "socialSecurity").base;
    expect(social).toBe(100_000_000 - 87_546);
    expect(lineOf(known, "finalPayFree")).toMatchObject({ kind: "nonTaxable", cents: 50_000_000 });
  });

  it("RF-RS-14: part time, the bonus is not topped up as the salary's health base is", () => {
    const record = recordWith([rowOf("hours", { hours: 24, fullWeek: 48 })]);
    const [none, some] = [december({ bonus: 0 }, record), december({ bonus: 40_000_000 }, record)];
    expect(lineOf(some, "health").base - lineOf(none, "health").base).toBe(40_000_000);
  });

  it("RF-RS-15: vacations pay as the salary does, with the month's own limits", () => {
    const { facts } = settleMonth(recordWith(), {
      ...{ month: "2027-01", news: { ...noNews, vacationDays: 14 }, amounts: { vacation: 14_000_000 } },
    });
    const none = settle(recordWith(), "2027-01").facts;
    expect(lineOf(facts, "pension").base - lineOf(none, "pension").base).toBe(14_000_000);
  });
});

it("RF-RS-57: neither the pay agreed nor what a usual month costs counts them", () => {
  const record = recordWith([
    rowOf("agreedPay", { as: "net", cents: 190_000_000 }),
    rowOf("agreedKind", { kind: "onAccount" }),
    rowOf("choice.isTaskPayOnTop", false),
  ]);
  const extraWith = (amounts: MonthAmounts): unknown => settleWith(record, { amounts }).agreed?.extra;
  expect(extraWith({ bonus: 95_000_000 })).toBe(extraWith({ bonus: 0 }));
  expect(totalsIn(record).net - 190_000_000).toBeLessThanOrEqual(1);
});

it("RF-RS-15: a half-year has 180 days, and only the ones since they started", () => {
  const since = (startedOn: string, month: string): number =>
    semesterDays({
      ...{ month, partialMonth: "thirty" },
      employment: { hours: 48, fullWeek: 48, seniorityFrom: startedOn, startedOn, leftOn: null },
    });
  expect(["2026-12", "2027-06", "2027-01"].map((month) => since("2021-12-01", month))).toEqual([
    180, 180, 30,
  ]);
  expect(since("2026-10-16", "2026-12")).toBe(75);
});
