// RF-RS-16 RF-RS-32: the sheet written from the worked lines is the approved one: every base and every amount comes from the calculation.
import { describe, expect, it, vi } from "vitest";
import { agreedExtra } from "../shared/agreedExtra";
import { type Asked, inventedValue, receiptOf } from "../shared/commerceMonth";
import { withIncomeTax } from "../shared/withIncomeTax";
import type { MonthFacts, WorkedLine } from "../shared/monthTypes";
import { approved, type Approved } from "./payslipFixtures";
import { renderPayslip } from "./renderPayslip";
import { type SheetHeading, sheetOf } from "./sheetOf";

// Drawing a PDF takes seconds on a busy machine, with coverage.
vi.setConfig({ testTimeout: 30_000 });

const insured = { agreementLife: inventedValue(638100), incomeTaxFrom: inventedValue(400_000_000) };
const askedFor: Record<string, Asked> = {
  emitido: {},
  borrador: {
    ...{
      employment: { seniorityFrom: "2024-03-15", startedOn: "2024-03-15" },
      news: { extraMinutes50: 360 },
    },
    agreedKind: "onAccount",
  },
  anulado: {
    ...{ category: "officeA", news: { absences: 1 } },
    employment: { hours: 24, seniorityFrom: "2016-08-01", startedOn: "2016-08-01" },
  },
};

const factsOf = (name: string): MonthFacts => {
  const worked = receiptOf({ ...askedFor[name], values: insured });
  // Everybody in the approved ones has the same insurer.
  const concepts = worked.concepts.map((one) =>
    one.id === "health" ? { ...one, name: "Obra social (OSECAC)" } : one,
  );
  const facts = { ...worked, concepts };
  if (name !== "borrador") return facts;
  const { extra } = agreedExtra(facts, { cents: 190_000_000, as: "net", yearsAt: "2026-12" });
  return { ...facts, values: { ...facts.values, agreedExtra: inventedValue(Number(extra)) } };
};
const linesOf = (facts: MonthFacts): WorkedLine[] => withIncomeTax(facts).lines ?? [];
const headingOf = ({ sheet }: Approved): SheetHeading => {
  const { number, issuedOn, business, employee, month, year, paidAt, paidOn, lastDeposit } = sheet;
  return { number, issuedOn, business, employee, month, year, paidAt, paidOn, lastDeposit };
};

describe("sheetOf", () => {
  it.each(approved)("RF-RS-32: writes the approved «$name»", (one) => {
    const facts = factsOf(one.name);
    expect(sheetOf(facts, linesOf(facts), headingOf(one))).toEqual(one.sheet);
  });

  it("RF-RS-16: each unit says what the line was worked out on", () => {
    const facts = receiptOf({
      ...{ employment: { hours: 24, startedOn: "2026-12-16" }, tasks: { collectsMoney: true } },
      news: { extraMinutes50: 90, minutesAboveDay: 60, holidays: 2, holidaysOff: 1 },
      values: { ...insured, cashShortage: inventedValue(1000) },
    });
    const lines = linesOf(facts);
    const unitOf = (id: string): string | undefined => {
      const at = lines.findIndex((line) => line.id === id);
      const { rows } = sheetOf(facts, lines, headingOf(approved[0] as Approved));
      return [...rows.taxable, ...rows.nonTaxable].find(({ name }) => name === lines[at]?.name)?.unit;
    };
    expect(["basic", "extra50", "aboveDay", "holiday", "holidayOff", "cashShortage"].map(unitOf)).toEqual([
      ...["15 días · 24/48 h", "1,5 h", "1 h", "2 días", "1 día", "Fijo"],
    ]);
  });

  it("RF-RS-05 RF-RS-32: a corrected line writes what counts, and the income tax goes with the deductions", async () => {
    const facts = { ...factsOf("emitido"), corrections: { basic: 132_000_000, incomeTax: 500_000 } };
    const sheet = sheetOf(facts, linesOf(facts), headingOf(approved[0] as Approved));
    expect(sheet.rows.taxable[0]).toMatchObject({ name: "Sueldo básico", cents: 132_000_000 });
    expect(sheet.rows.deductions.at(-1)).toMatchObject({ name: "Impuesto a las Ganancias", cents: 500_000 });
    // The figures belong together: it can be drawn.
    const options = { copies: ["Sin valor"], stamp: null, logo: null, madeAt: new Date(0) };
    await expect(renderPayslip(sheet, options)).resolves.toBeInstanceOf(Buffer);
  });
});
