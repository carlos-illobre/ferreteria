// RF-RS-05 RF-RS-18 RF-RS-19 RF-RS-26 RF-RS-32: what the accountant writes over a line, the income tax and the warning of high deductions.
import { describe, expect, it } from "vitest";
import { calculate } from "./calculate";
import { type Asked, inventedValue, receiptOf } from "./commerceMonth";
import { costGroups } from "./costGroups";
import { hasHighDeductions } from "./hasHighDeductions";
import type { Concept, WorkedLine } from "./monthTypes";
import { totalsOf } from "./totalsOf";
import { withIncomeTax } from "./withIncomeTax";

const linesOf = (asked: Asked = {}): WorkedLine[] => calculate(receiptOf(asked)).lines as WorkedLine[];
const lineOf = (id: string, asked: Asked = {}): WorkedLine | undefined =>
  linesOf(asked).find((line) => line.id === id);

describe("a corrected line", () => {
  it("RF-RS-26: keeps what was worked out, and what depends on it follows what was written", () => {
    const asked = { corrections: { basic: 140_000_000 } };
    expect(lineOf("basic", asked)).toMatchObject({ cents: 140_000_000, calculated: 132_309_100 });
    expect(lineOf("seniority", asked)).toMatchObject({ cents: 7_000_000, calculated: 7_000_000 });
    expect(lineOf("pension", asked)?.base).toBe(totalsOf(linesOf(asked)).taxable);
  });

  it("RF-RS-26: written as zero it still shows, and only that line changes if nothing depends on it", () => {
    const asked = { corrections: { union: 0 } };
    const { cents, calculated } = lineOf("union", asked) as WorkedLine;
    expect(cents).toBe(0);
    expect(totalsOf(linesOf(asked)).net).toBe(totalsOf(linesOf()).net + calculated);
  });

  it("RF-RS-26: one the month did not have can be written", () => {
    expect(lineOf("absence", { corrections: { absence: -1000 } })).toMatchObject({
      cents: -1000,
      calculated: 0,
    });
  });

  it("RF-RS-26: of half a week or half a month, a full one takes it in proportion", () => {
    const half: Asked = { employment: { hours: 24 }, corrections: { basic: 70_000_000 } };
    // Health as a full week: 1.400.000 + 5 %, its twelfth, and 105.000 with its twelfth.
    expect(lineOf("health", half)?.base).toBe(147_000_000 + 12_250_000 + 11_375_000);
    const late: Asked = {
      ...{ employment: { startedOn: "2026-12-16" }, news: { holidays: 1 } },
      corrections: { basic: 70_000_000 },
    };
    // A whole month: 1.400.000 + 70.000 and its twelfth, ÷ 25.
    expect(lineOf("holiday", late)?.cents).toBe(6_370_000);
  });
});

describe("the income tax", () => {
  const month = (values: Asked["values"]): ReturnType<typeof withIncomeTax> =>
    withIncomeTax(receiptOf({ values: values ?? {} }));
  const { gross, net } = totalsOf(linesOf());

  it("RF-RS-18: under the pay the accountant said there is no line", () => {
    const { lines } = month({ incomeTaxFrom: inventedValue(gross + 1) });
    expect(lines).toEqual(linesOf());
  });

  it("RF-RS-05 RF-RS-18: from that pay on it waits for the amount", () => {
    expect(month({ incomeTaxFrom: inventedValue(gross) })).toEqual({
      lines: null,
      missing: ["incomeTax"],
      problems: [],
    });
  });

  it("RF-RS-32: with the amount it is a deduction, in a group of its own, and the groups still add to the cost", () => {
    const lines =
      month({ incomeTaxFrom: inventedValue(gross), incomeTax: inventedValue(1_000_000) }).lines ?? [];
    const totals = totalsOf(lines);
    expect(totals.net).toBe(net - 1_000_000);
    const groups = costGroups(lines);
    expect(groups.at(-1)).toEqual({ group: "other", fromEmployee: 1_000_000, fromEmployer: 0 });
    expect(groups.reduce((sum, one) => sum + one.fromEmployee + one.fromEmployer, totals.net)).toBe(
      totals.cost,
    );
  });

  it("RF-RS-04: a zero says it does not apply; without the pay to look at, that is what is missing", () => {
    expect(month({ incomeTaxFrom: inventedValue(gross), incomeTax: inventedValue(0) }).lines).toEqual(
      linesOf(),
    );
    expect(month({}).missing).toEqual(["incomeTaxFrom"]);
    expect(month({ basic: [] }).missing).toEqual(["basic"]);
  });

  it("RF-RS-26: the amount can also be written over the line, waiting for it or not", () => {
    const writing = (amount: number, asked: Asked = {}): ReturnType<typeof withIncomeTax> =>
      withIncomeTax(receiptOf({ ...asked, corrections: { incomeTax: amount } }));
    const waiting: Asked = { values: { incomeTaxFrom: inventedValue(gross) } };
    for (const asked of [waiting, {}]) {
      const lines = writing(1_000_000, asked).lines ?? [];
      expect(lines.at(-1)).toMatchObject({ id: "incomeTax", cents: 1_000_000, calculated: 0 });
      expect(totalsOf(lines).net).toBe(net - 1_000_000);
    }
    const loaded = writing(1_000_000, { values: { incomeTax: inventedValue(700_000) } }).lines ?? [];
    expect(loaded.at(-1)).toMatchObject({ cents: 1_000_000, calculated: 700_000 });
    expect(writing(0, waiting).lines).toEqual(linesOf());
  });
});

describe("high deductions", () => {
  const garnishment: Concept = {
    ...{ id: "garnishment", kind: "deduction", name: "Embargo", base: [] },
    form: { type: "flat", value: "garnishment" },
  };
  const isHigh = (cents: number): boolean => {
    const facts = receiptOf({ values: { garnishment: inventedValue(cents) } });
    const concepts = [...facts.concepts, garnishment];
    return hasHighDeductions(calculate({ ...facts, concepts }).lines ?? [], concepts);
  };

  it("RF-RS-19: more than 20 % besides what the law orders is high; exactly 20 % is not (LCT art. 133)", () => {
    const { gross } = totalsOf(linesOf());
    const dues = (lineOf("union")?.cents ?? 0) + (lineOf("federation")?.cents ?? 0);
    const fifth = Math.floor(gross / 5) - dues;
    expect([0, fifth, fifth + 1].map(isHigh)).toEqual([false, false, true]);
  });
});
