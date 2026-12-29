// RF-RS-04 RF-RS-14 RF-RS-22 RF-RS-32 RF-RS-62: a whole receipt, from the pay to the cost, to the cent.
import { describe, expect, it } from "vitest";
import { calculate } from "./calculate";
import { employerProposals } from "./commerceDueValues";
import { type Asked, filledIn, inventedValue as value, receiptOf } from "./commerceMonth";
import { costGroups } from "./costGroups";
import type { WorkedLine } from "./monthTypes";
import { totalsOf } from "./totalsOf";

const month = (asked: Asked = {}): ReturnType<typeof calculate> => calculate(receiptOf(asked));
const linesOf = (asked: Asked = {}): WorkedLine[] => month(asked).lines as WorkedLine[];
const lineOf = (id: string, asked: Asked = {}): WorkedLine | undefined =>
  linesOf(asked).find((line) => line.id === id);

describe("the cost by groups", () => {
  it("RF-RS-32: the groups and the net are the whole cost", () => {
    const lines = linesOf();
    const { net, cost } = totalsOf(lines);
    const shared = costGroups(lines).reduce((sum, one) => sum + one.fromEmployee + one.fromEmployer, 0);
    expect(net + shared).toBe(cost);
    expect(costGroups(lines).find(({ group }) => group === "union")).toMatchObject({ fromEmployee: 4046915 });
  });

  it("RF-RS-60: OSECAC's fixed amount goes under health, or under union if the accountant says so", () => {
    const employerOf = (group: string, asked: Asked): number =>
      costGroups(linesOf(asked)).find((one) => one.group === group)?.fromEmployer ?? 0;
    const asUnion: Asked = { choices: { agreementHealthGroup: "union" } };
    expect(employerOf("health", {}) - employerOf("health", asUnion)).toBe(2800000);
    expect(employerOf("union", asUnion) - employerOf("union", {})).toBe(2800000);
  });
});

describe("the bases", () => {
  it("RF-RS-14: what the employee pays by law, never on more than the greatest base; the dues, on all of it", () => {
    const asked = { values: { basic: value(600000000) } };
    expect(lineOf("pension", asked)).toMatchObject({ base: 496718395, cents: 54639023 });
    // ARCA, guide 18 of the Libro de Sueldos Digital: base 4 has it, base 8 has not.
    expect(lineOf("health", asked)).toMatchObject({ base: 496718395, cents: 14901552 });
    expect(lineOf("employerHealth", asked)?.base).toBe(totalsOf(linesOf(asked)).gross);
    expect(lineOf("union", asked)?.base).toBe(totalsOf(linesOf(asked)).gross);
    // What the business pays has no greatest base (Ley 24.241 art. 9).
    expect(lineOf("socialSecurity", asked)?.base).toBeGreaterThan(496718395);
  });

  it("RF-RS-60: in a month worked in part, the greatest base goes by its days, or whole", () => {
    const asked: Asked = {
      ...{ values: { basic: value(900000000) }, employment: { startedOn: "2026-12-16" } },
    };
    expect(lineOf("pension", asked)?.base).toBe(248359198);
    expect(lineOf("health", asked)?.base).toBe(248359198);
    expect(lineOf("pension", { ...asked, choices: { isCapByDays: false } })?.base).toBe(496718395);
  });

  it("RF-RS-14: never on less than the least base", () => {
    const asked = { values: { basic: value(10000000) } };
    expect(lineOf("pension", asked)?.base).toBe(15283861);
    expect(lineOf("socialSecurity", asked)?.base).toBe(15283861);
  });

  it("RF-RS-14: contributions take off $ 7.003,68 and, in a small payroll, its share of $ 10.000", () => {
    const { taxable } = totalsOf(linesOf());
    expect(lineOf("socialSecurity")?.base).toBe(taxable - 700368 - 1000000);
    const ofFour = employerProposals({ hasSmallBusinessCertificate: true, payrollSize: 4 });
    expect(lineOf("socialSecurity", { values: ofFour })?.base).toBe(taxable - 700368 - 250000);
    const ofThirty = employerProposals({ hasSmallBusinessCertificate: true, payrollSize: 30 });
    expect(lineOf("socialSecurity", { values: ofThirty })?.base).toBe(taxable - 700368);
  });

  it("RF-RS-60: an absence takes its thirtieth of the $ 7.003,68, or none", () => {
    const asked: Asked = { news: { absences: 3 } };
    const { taxable } = totalsOf(linesOf(asked));
    expect(lineOf("socialSecurity", asked)?.base).toBe(taxable - 630331 - 1000000);
    const whole: Asked = { ...asked, choices: { absenceLowersCut: false } };
    expect(lineOf("socialSecurity", whole)?.base).toBe(taxable - 700368 - 1000000);
  });

  it("RF-RS-14: half the hours take off half, and pay the health of a whole week (LCT art. 92 ter)", () => {
    const half = { employment: { hours: 24 } };
    expect(lineOf("socialSecurity", half)?.base).toBe(totalsOf(linesOf(half)).taxable - 350184 - 1000000);
    expect(lineOf("health", half)).toMatchObject({ base: 161876601, cents: 4856298 });
    expect(lineOf("employerHealth", half)?.base).toBe(161876601);
  });

  it("RF-RS-14: what was agreed on top is not doubled: the scale's full week, or what is paid if it is more", () => {
    const agreeing = (extra: number): Asked => ({
      ...{ employment: { hours: 24 }, agreedKind: "voluntary", values: { agreedExtra: value(extra) } },
    });
    expect(lineOf("health", agreeing(100_000_000))?.base).toBe(161876601);
    expect(lineOf("employerHealth", agreeing(100_000_000))?.base).toBe(161876601);
    const more = agreeing(200_000_000);
    expect(lineOf("health", more)?.base).toBe(totalsOf(linesOf(more)).gross);
    // Extra hours do not lift it either.
    const busy: Asked = { employment: { hours: 24 }, news: { minutesAboveDay: 600 } };
    expect(lineOf("health", busy)?.base).toBe(161876601);
  });

  it("RF-RS-14: full time, a month with absences pays health on what was paid", () => {
    const asked: Asked = { news: { absences: 5 } };
    expect(lineOf("health", asked)?.base).toBe(totalsOf(linesOf(asked)).gross);
  });

  it("RF-RS-14: a month with no day paid owes no percentage", () => {
    const lines = linesOf({ news: { absences: 30 } });
    expect(lines.filter(({ kind }) => kind === "deduction")).toEqual([]);
    expect(lineOf("health", { employment: { hours: 24 }, news: { absences: 30 } })).toBeUndefined();
  });
});

describe("what the business fills in", () => {
  it("RF-RS-62: the labour fund changes where the 18 % goes, not how much it is", () => {
    for (const hasSmallBusinessCertificate of [true, false]) {
      const values = employerProposals({ hasSmallBusinessCertificate, payrollSize: 1 });
      const rates = ["socialSecurityRate", "employerPamiRate", "laborFundRate"].map(
        (id) => values[id]?.[0]?.value ?? Number.NaN,
      );
      expect(rates.reduce((sum, rate) => sum + rate, 0)).toBe(1800);
    }
  });

  it("RF-RS-04 RF-RS-60: what has no proposal is missing, one by one", () => {
    const missing = month({
      values: Object.fromEntries(Object.keys(filledIn).map((id) => [id, []])),
    }).missing;
    expect(missing?.toSorted()).toEqual(Object.keys(filledIn).toSorted());
  });

  it("RF-RS-22: next month's bases are asked for only near them", () => {
    expect(month({ month: "2027-01" }).missing).toBeNull();
    expect(month({ month: "2027-01", values: { basic: value(600000000) } })).toEqual({
      ...{ lines: null, missing: ["greatestBase"], problems: [] },
    });
  });

  it("RF-RS-22: the life insurance ends in February, and the dues' suspended limit in April", () => {
    expect(month({ month: "2027-03" }).missing).toEqual(["lifeInsurance"]);
    const insured = { lifeInsurance: value(42462) };
    expect(month({ month: "2027-04", values: insured }).missing).toBeNull();
    expect(month({ month: "2027-05", values: insured }).missing).toEqual(["unionRate", "federationRate"]);
  });

  it("RF-RS-62: INACAP is another amount every month", () => {
    const amounts = ["2026-12", "2027-01", "2027-02"].map((at) => lineOf("training", { month: at })?.cents);
    expect(amounts).toEqual([639111, 649111, 659111]);
    expect(lineOf("training")?.source).toContain("inacap");
  });

  it.each([0, -3, 1.5, Number.NaN])(
    "RF-RS-04: a payroll of %d people is not one: it is asked",
    (payrollSize) => {
      const values = employerProposals({ hasSmallBusinessCertificate: true, payrollSize });
      expect(month({ values }).missing).toEqual(["smallPayrollCut"]);
    },
  );
});
