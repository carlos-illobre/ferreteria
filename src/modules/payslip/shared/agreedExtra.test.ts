// RF-RS-57 RF-RS-58: the pay agreed above the scale, there and back, with invented amounts.
import { describe, expect, it } from "vitest";
import { agreedExtra, type AgreedExtra, type AgreedPay } from "./agreedExtra";
import { calculate } from "./calculate";
import { type Asked, inventedValue, receiptOf } from "./commerceMonth";
import type { WorkedLine } from "./monthTypes";
import { totalsOf } from "./totalsOf";

const onAccount: Asked = { agreedKind: "onAccount" };
type Agreed = Omit<AgreedPay, "yearsAt"> & Partial<AgreedPay>;
// Agreed this month, if nothing else is said.
const answerTo = (agreed: Agreed, asked: Asked = {}): AgreedExtra =>
  agreedExtra(receiptOf({ ...onAccount, ...asked }), { yearsAt: asked.month ?? "2026-12", ...agreed });
type Found = Extract<AgreedExtra, { missing: null }>;
const extraFor = (agreed: Agreed, asked: Asked = {}): Found => answerTo(agreed, asked) as Found;
const linesWith = (extra: number, asked: Asked = {}): WorkedLine[] =>
  calculate(
    receiptOf({ ...onAccount, ...asked, values: { ...asked.values, agreedExtra: inventedValue(extra) } }),
  ).lines as WorkedLine[];
const leastNet = extraFor({ cents: 1, as: "net" }).least;

describe("agreedExtra", () => {
  it("RF-RS-58: gives back the net agreed, to the cent or one cent over, in every one of 40 pays", () => {
    const overs = Array.from({ length: 40 }, (_, step) => {
      const cents = leastNet + 1 + step * 785_461;
      const { extra, over } = extraFor({ cents, as: "net" });
      expect(totalsOf(linesWith(extra)).net).toBe(cents + over);
      return over;
    });
    expect(overs.every((over) => over === 0 || over === 1)).toBe(true);
    expect(overs.filter((over) => over === 0).length).toBeGreaterThan(35);
  }, 30_000);

  it("RF-RS-58: when the first extra that is enough gives a cent too many, a neighbour gives it exact", () => {
    const { extra, over } = extraFor({ cents: 151_078_249, as: "net" });
    expect(over).toBe(0);
    expect([1, 2, 3].map((less) => totalsOf(linesWith(extra - less)).net)).toContain(151_078_250);
  });

  it("RF-RS-57: agreed as gross, the extra and its twelfth of attendance reach it", () => {
    const { extra, over } = extraFor({ cents: 200_000_000, as: "gross" });
    const { gross } = totalsOf(linesWith(extra));
    expect(gross).toBe(200_000_000 + over);
    expect(over).toBeLessThanOrEqual(1);
  });

  it("RF-RS-57: exactly the scale adds nothing; less than it says so and stays in the scale", () => {
    expect(extraFor({ cents: leastNet, as: "net" })).toMatchObject({
      extra: 0,
      over: 0,
      isBelowScale: false,
    });
    expect(extraFor({ cents: leastNet - 1, as: "net" })).toMatchObject({ extra: 0, isBelowScale: true });
    expect(extraFor({ cents: leastNet + 1, as: "net" }).extra).toBeGreaterThan(0);
  });

  it("RF-RS-57: is worked out for a month without news, whatever this one had", () => {
    const agreed: Agreed = { cents: leastNet + 5_000_000, as: "net" };
    const news = { news: { absences: 2, extraMinutes50: 90 }, employment: { startedOn: "2026-12-16" } };
    expect(extraFor(agreed, news)).toEqual(extraFor(agreed));
  });

  it.each([90_000_000, 240_000_000])("RF-RS-57: half the hours reach the %d agreed for them", (cents) => {
    const half: Asked = { employment: { hours: 24 } };
    const { extra, over } = extraFor({ cents, as: "net" }, half);
    expect(totalsOf(linesWith(extra, half)).net).toBe(cents + over);
  });

  it("RF-RS-57: on account, a higher scale takes part of the extra, or all of it", () => {
    const agreed: Agreed = { cents: 180_000_000, as: "gross" };
    const extraAt = (basic: number): number =>
      extraFor(agreed, { values: { basic: inventedValue(basic) } }).extra;
    expect(extraAt(140_000_000)).toBeLessThan(extraAt(132_309_100));
    expect(extraAt(140_000_000)).toBeGreaterThan(0);
    expect(extraAt(180_000_000)).toBe(0);
  });

  it("RF-RS-04: says what is missing, for the scale or only for the pay agreed", () => {
    expect(answerTo({ cents: 200_000_000, as: "net" }, { month: "2027-06" }).missing).toEqual(
      expect.arrayContaining(["basic", "raise", "recovery"]),
    );
    const near = answerTo({ cents: 480_000_000, as: "gross" }, { month: "2027-01" });
    expect(near).toEqual({ extra: null, missing: ["greatestBase"], problems: [] });
  });

  it("RF-RS-60: on account, new years of seniority are paid on top, unless the accountant says they are taken in", () => {
    const agreed: Agreed = { cents: 180_000_000, as: "gross" };
    // From the fifth year to the sixth, with the same scale.
    const sixth: Asked = { employment: { seniorityFrom: "2020-12-01" } };
    const fifth = extraFor(agreed).extra;
    expect(extraFor(agreed, sixth).extra).toBeLessThan(fifth);
    const kept = extraFor({ ...agreed, yearsAt: "2025-12" }, sixth).extra;
    expect(kept).toBe(fifth);
    const { gross } = totalsOf(linesWith(kept, sixth));
    // One more year: 1 % of 1.323.091 and of 100.000, and its twelfth.
    expect(gross).toBe(180_000_000 + 1_323_091 + 110_258 + 108_333);
  });

  it.each([0, -1, 0.5, Number.NaN, 1e14])("RF-RS-04: %d is not a pay to agree", (cents) => {
    expect(answerTo({ cents, as: "net" })).toEqual({ extra: null, missing: [], problems: ["agreed"] });
  });

  it("RF-RS-04: with facts that cannot be true it says so", () => {
    const asked = { employment: { hours: 0 } };
    expect(answerTo({ cents: 90_000_000, as: "net" }, asked)).toMatchObject({ problems: ["hours"] });
  });
});

describe("the agreed pay in the month", () => {
  const extra = 10_000_000;
  const lineOf = (id: string, asked: Asked = {}): WorkedLine | undefined =>
    linesWith(extra, asked).find((line) => line.id === id);

  it("RF-RS-57: is a line of its own that pays contributions, named as the accountant chose", () => {
    expect(lineOf("agreed")).toMatchObject({
      kind: "taxable",
      name: "A cuenta de futuros aumentos",
      cents: extra,
    });
    expect(lineOf("agreed", { agreedKind: "voluntary" })?.name).toBe("Adicional voluntario");
  });

  it("RF-RS-57: absences, extra hours and attendance count it", () => {
    // 1.389.245,55 + 100.000 and their twelfth: 1.613.349,35; ÷ 200 × 1,5.
    expect(lineOf("extra50", { news: { extraMinutes50: 60 } })?.cents).toBe(1_210_012);
    // The same ÷ 30.
    expect(lineOf("absence", { news: { absences: 1 } })?.cents).toBe(-5_377_831);
    expect(lineOf("attendance")?.base).toBe(138_924_555 + extra);
  });

  it("RF-RS-60: the accountant may leave it out of the attendance pay", () => {
    expect(lineOf("attendance", { choices: { attendanceCountsAgreed: false } })?.base).toBe(138_924_555);
  });
});
