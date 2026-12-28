// RF-RS-04 RF-RS-14 RF-RS-22 RF-RS-32 RF-RS-62: a whole receipt, from the pay to the cost, to the cent.
import { describe, expect, it } from "vitest";
import { calculate } from "./calculate";
import { dueConcepts, dueValues, employerProposals } from "./commerceDues";
import { paidConcepts, paidValues } from "./commerceConcepts";
import { type Asked, categoryOf, factsOf } from "./commerceMonth";
import { costGroups } from "./costGroups";
import type { DatedValue, Values, WorkedLine } from "./monthTypes";
import { publishedCases } from "./publishedCases";
import { totalsOf } from "./totalsOf";

const value = (cents: number): DatedValue[] => [
  { from: "2026-12", until: null, value: cents, source: "invented" },
];
// What has no proposal, filled in with invented amounts.
const filledIn: Values = {
  ...{ workRiskRate: value(300), workRiskSum: value(176500), training: value(500000) },
  ...{ retirementRate: value(160), agreementLife: value(600000) },
};
const small = employerProposals({ hasSmallBusinessCertificate: true, payrollSize: 1 });
const all: Values = { ...paidValues(categoryOf("salesB")), ...dueValues, ...small, ...filledIn };
const concepts = [...paidConcepts(), ...dueConcepts(paidConcepts())];

const month = (asked: Asked = {}): ReturnType<typeof calculate> =>
  calculate(factsOf({ concepts, ...asked, values: { ...all, ...asked.values } }));
const linesOf = (asked: Asked = {}): WorkedLine[] => month(asked).lines as WorkedLine[];
const lineOf = (id: string, asked: Asked = {}): WorkedLine | undefined =>
  linesOf(asked).find((line) => line.id === id);
const caseOf = (name: string): (typeof publishedCases)[number] =>
  publishedCases.find((one) => one.name.startsWith(name)) as (typeof publishedCases)[number];

describe("a whole receipt", () => {
  it("RF-RS-14: is the one worked by hand, deductions and net", () => {
    const { totals, lines } = caseOf("by hand");
    const worked = linesOf();
    expect(totalsOf(worked)).toMatchObject({
      ...{ gross: totals.gross, deductions: totals.deductions, net: totals.net },
    });
    const deductions = lines.filter(({ kind }) => kind === "deduction");
    expect(worked.filter(({ kind }) => kind === "deduction")).toMatchObject(deductions);
  });

  it("RF-RS-14: is the published model line by line, given its pay", () => {
    const { lines, totals } = caseOf("Ignacio");
    // Its pay as amounts of the month; its business pays the 18 % in one line.
    const paid = lines.filter(({ kind }) => kind === "taxable" || kind === "nonTaxable");
    const given = paid.map(({ id, kind }) => ({
      ...{ id, kind, name: id, base: [] },
      form: { type: "flat" as const, value: id },
    }));
    const values: Values = {
      ...Object.fromEntries(paid.map(({ id, cents }) => [id, value(cents)])),
      ...{ socialSecurityRate: value(1800), employerPamiRate: value(0), laborFundRate: value(0) },
      ...{ training: value(556794), agreementLife: value(638100) },
    };
    const worked = linesOf({ values, concepts: [...given, ...dueConcepts(given)] });
    expect(worked).toMatchObject(lines);
    expect(worked).toHaveLength(lines.length);
    expect(totalsOf(worked)).toEqual(totals);
  });

  it("RF-RS-32: the groups and the net are the whole cost", () => {
    const lines = linesOf();
    const { net, cost } = totalsOf(lines);
    const shared = costGroups(lines).reduce((sum, one) => sum + one.fromEmployee + one.fromEmployer, 0);
    expect(net + shared).toBe(cost);
    expect(costGroups(lines).find(({ group }) => group === "union")).toMatchObject({ fromEmployee: 4046915 });
  });
});

describe("the bases", () => {
  it("RF-RS-14: pension and PAMI never on more than the greatest base; health and dues on all of it", () => {
    const asked = { values: { basic: value(600000000) } };
    expect(lineOf("pension", asked)).toMatchObject({ base: 496718395, cents: 54639023 });
    expect(lineOf("union", asked)?.base).toBe(totalsOf(linesOf(asked)).gross);
    // What the business pays has no greatest base (Ley 24.241 art. 9).
    expect(lineOf("socialSecurity", asked)?.base).toBeGreaterThan(496718395);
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

  it("RF-RS-14: half the hours take off half, and pay the health of a whole week (LCT art. 92 ter)", () => {
    const half = { employment: { hours: 24 } };
    expect(lineOf("socialSecurity", half)?.base).toBe(totalsOf(linesOf(half)).taxable - 350184 - 1000000);
    expect(lineOf("health", half)).toMatchObject({ base: 161876601, cents: 4856298 });
    expect(lineOf("employerHealth", half)?.base).toBe(161876601);
  });

  it("RF-RS-14: a month nobody worked in owes nothing, not even the fixed amounts", () => {
    expect(linesOf({ employment: { startedOn: "2027-01-01" } })).toEqual([]);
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
      ...{ lines: null, missing: ["greatestBase"] },
    });
  });

  it("RF-RS-22: the life insurance ends in February and is asked for in March", () => {
    expect(month({ month: "2027-03" }).missing).toEqual(["lifeInsurance"]);
  });
});
