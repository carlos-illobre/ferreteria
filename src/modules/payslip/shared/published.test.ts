// RF-RS-14 RF-RS-17: whole receipts that someone else published, and the one worked by hand, from the facts to the cent.
import { describe, expect, it } from "vitest";
import { calculate } from "./calculate";
import { type Asked, receiptOf } from "./commerceMonth";
import type { Concept, MonthFacts, Values } from "./monthTypes";
import { type PublishedCase, publishedCases } from "./publishedCases";
import { totalsOf } from "./totalsOf";

// Those values counted in the month of the receipt, whatever the ones the application has.
const inMonth = (values: Values, amounts: Record<string, number>, month: string): Values =>
  Object.fromEntries(
    Object.entries({ ...values, ...amounts }).map(([id, value]) => {
      const amount = typeof value === "number" ? value : Number(value.at(0)?.value);
      return [id, [{ from: month, until: month, value: amount, source: "" }]];
    }),
  );

const officeA: Asked = {
  ...{ category: "officeA", employment: { seniorityFrom: "2016-05-01", startedOn: "2016-05-01" } },
};
// The page pays the 18 % in one line. The fixed part of the work risk insurance is what its amount has over the 3 %.
const oneLine = { socialSecurityRate: 1800, employerPamiRate: 0, laborFundRate: 0 };

const factsFor = (asked: Asked, amounts: Record<string, number>): MonthFacts => {
  const facts = receiptOf({ ...officeA, ...asked });
  return { ...facts, values: inMonth(facts.values, { ...oneLine, ...amounts }, facts.month) };
};

const expectReceipt = (facts: MonthFacts, { lines, totals }: PublishedCase): void => {
  const worked = calculate(facts).lines ?? [];
  const cents = (all: readonly { id: string; cents: number }[]): Record<string, number> =>
    Object.fromEntries(all.map((line) => [line.id, line.cents]));
  const isPublished = lines.some(({ kind }) => kind === "employer");
  const shown = worked.filter(({ kind }) => isPublished || kind !== "employer");
  expect(cents(shown)).toEqual(cents(lines));
  expect(totalsOf(shown)).toEqual(totals);
};

describe("published receipts", () => {
  it("RF-RS-14: May 2026, an ordinary month", () => {
    const facts = factsFor(
      { month: "2026-05" },
      {
        ...{ basic: 110812200, raise: 10000000, recovery: 2000000, workRiskSum: 176500 },
        ...{ training: 556794, agreementLife: 638100 },
      },
    );
    expectReceipt(facts, publishedCases.may);
  });

  it("RF-RS-14: November 2026, with holidays and a sum that nothing counts", () => {
    const onlyOnce: Concept = {
      ...{ id: "onlyOnce", kind: "nonTaxable", name: "Suma no rem. única", base: [], isOutsideDues: true },
      form: { type: "monthly", value: "onlyOnce" },
    };
    const facts = factsFor(
      { month: "2026-11", news: { holidays: 1, holidaysOff: 2 } },
      {
        ...{ basic: 124666400, raise: 10000000, recovery: 2000000, onlyOnce: 2500000 },
        ...{ smallPayrollCut: 0, workRiskSum: 201000, training: 616724, agreementLife: 720381 },
      },
    );
    expectReceipt({ ...facts, concepts: [...facts.concepts, onlyOnce] }, publishedCases.november);
  });

  it("RF-RS-14: December 2026, with the application's own scale", () => {
    const facts = receiptOf({ ...officeA, news: { holidays: 1, holidaysOff: 1 } });
    expectReceipt(facts, publishedCases.december);
  });

  it("RF-RS-14: and the one worked by hand", () => {
    expectReceipt(receiptOf(), publishedCases.byHand);
  });
});
