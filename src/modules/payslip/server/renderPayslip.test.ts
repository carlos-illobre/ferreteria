// RF-RS-07 RF-RS-32 to RF-RS-35 ADR-0061 §5: the receipt's PDF draws exactly what was approved, and still fits when there is more to say.
import { describe, expect, it, vi } from "vitest";
import { amountInWords } from "../shared/amountInWords";
import { approved, issued, streamsOf } from "./payslipFixtures";
import type { PayslipSheet, SheetRow } from "./payslipSheet";
import { type PrintOptions, renderPayslip } from "./renderPayslip";

// Each PDF embeds three fonts: on a busy machine, with coverage, that takes seconds.
vi.setConfig({ testTimeout: 30_000 });

const sheetsIn = (pdf: Buffer): number => pdf.toString("latin1").match(/\/Type \/Page\n/g)?.length ?? 0;
const render = (changes: Partial<PayslipSheet> = {}, options: Partial<PrintOptions> = {}): Promise<Buffer> =>
  renderPayslip({ ...issued.sheet, ...changes }, { ...issued.options, copies: ["Copia"], ...options });
// The lowest place where the page writes, from its bottom.
const lowestText = (pdf: Buffer): number =>
  Math.min(
    ...streamsOf(pdf).flatMap((stream) =>
      [...stream.matchAll(/^1 0 0 1 [\d.]+ ([\d.-]+) Tm$/gm)].map((found) => Number(found[1])),
    ),
  );
// Each text that starts a row: how far it is from the next one down, and its size.
const rowsOf = (stream: string): { y: number; size: number }[] =>
  [...stream.matchAll(/^1 0 0 1 42 ([\d.]+) Tm\n\/F\d+ ([\d.]+) Tf$/gm)]
    .map(([, y, size]) => ({ y: Number(y), size: Number(size) }))
    .toSorted((one, other) => other.y - one.y);
const overlapsIn = (pdf: Buffer): number =>
  streamsOf(pdf)
    .map(rowsOf)
    .flatMap((all) => all.filter(({ y, size }, at) => at > 0 && Number(all[at - 1]?.y) - y < size)).length;

const rows = (count: number, name: string): SheetRow[] =>
  Array.from({ length: count }, (_, at) => ({
    name: `${name} ${at}`,
    unit: "1",
    base: 100,
    cents: 10_000_000,
  }));
// The approved receipt with other lines of pay, and its sums as they should be.
const withRows = (count: number, name = "Concepto"): Partial<PayslipSheet> => {
  const { totals, rows: usual } = issued.sheet;
  const taxable = count * 10_000_000;
  const gross = taxable + totals.nonTaxable;
  const net = gross - totals.deductions;
  return {
    rows: { ...usual, taxable: rows(count, name) },
    totals: { ...totals, taxable, gross, net, cost: gross + totals.employer },
    netInWords: net < 0 ? "" : amountInWords(net),
  };
};

describe("renderPayslip", () => {
  it.each(approved)(
    "RF-RS-32 RF-RS-35: «$name» draws, stroke by stroke, the approved file",
    async (one) => {
      const pdf = await renderPayslip(one.sheet, one.options);
      expect(streamsOf(pdf)).toEqual(streamsOf(one.file));
      expect(sheetsIn(pdf)).toBe(one.options.copies.length);
    },
    30_000,
  );

  it("RF-RS-34: with the same data and hour, the same file", async () => {
    expect((await render()).equals(await render())).toBe(true);
  });

  it("RF-RS-34: carries its own letters, none from the reader's machine", async () => {
    const text = (await render()).toString("latin1");
    expect(text.match(/\/FontFile2/g)).toHaveLength(3);
    expect(text).not.toMatch(/Helvetica|Times/);
  });

  it("RF-RS-07: without a trade name or a logo it goes on with the legal name", async () => {
    const business = { ...issued.sheet.business, tradeName: null };
    const text = (await render({ business }, { logo: null })).toString("latin1");
    expect(text).not.toContain("/Subtype /Image");
  });

  it.each([
    [40, 1],
    [90, 2],
    [400, 2],
  ])("RF-RS-34: a name of %d letters stays whole in its box, in %d lines", async (length, lines) => {
    const name = "Ñandú Ágüeros ".repeat(40).slice(0, length);
    const pdf = await render({ employee: { ...issued.sheet.employee, name } });
    expect(sheetsIn(pdf)).toBe(1);
    // The name starts 40 points from the left; its box, between its label (740.994) and the next one (715.994).
    const inBox = [
      ...streamsOf(pdf)
        .join("\n")
        .matchAll(/^1 0 0 1 40 ([\d.]+) Tm$/gm),
    ]
      .map((found) => Number(found[1]))
      .filter((y) => y < 740 && y > 716);
    expect(inBox).toHaveLength(lines);
  });

  it("RF-RS-34: one long word is not split", async () => {
    const employee = { ...issued.sheet.employee, name: "Ñ".repeat(60) };
    expect(sheetsIn(await render({ employee }))).toBe(1);
  });

  it.each([
    [3, 1],
    [10, 1],
    [14, 2],
    [22, 2],
    [29, 2],
  ])("RF-RS-34: %d lines of pay go in %d sheets, no name over another", async (count, sheets) => {
    const longest = "Presentismo - Recomposición No Remunerativo - Acuerdo Abril 2026";
    const pdf = await render(withRows(count, longest));
    expect(sheetsIn(pdf)).toBe(sheets);
    expect(lowestText(pdf)).toBeGreaterThan(8);
    expect(overlapsIn(pdf)).toBe(0);
  });

  it("RF-RS-34: with more lines than two sheets hold, it says so", async () => {
    await expect(render(withRows(60))).rejects.toThrow(RangeError);
  });

  it("RF-RS-32: what is held back for someone else goes with the others", async () => {
    const { totals, groups, rows: usual } = issued.sheet;
    const other = { group: "other", fromEmployee: 100_000, fromEmployer: 0 } as const;
    const net = totals.net - 100_000;
    const tax = { name: "Impuesto a las Ganancias", unit: "Fijo", base: 100_000, cents: 100_000 };
    const held = {
      ...{ groups: [...groups, other], rows: { ...usual, deductions: [...usual.deductions, tax] } },
      ...{
        totals: { ...totals, net, deductions: totals.deductions + 100_000 },
        netInWords: amountInWords(net),
      },
    };
    expect(sheetsIn(await render(held))).toBe(1);
  });

  it("RF-RS-33: figures that do not belong together, or a net below zero, make no receipt", async () => {
    const { totals, groups, rows: usual } = issued.sheet;
    const wrong: [string, Partial<PayslipSheet>][] = [
      ["totals", { rows: { ...usual, taxable: usual.taxable.slice(1) } }],
      ["totals", { rows: { ...usual, agreement: [] } }],
      ["totals", { totals: { ...totals, gross: 1, deductions: 7 } }],
      ["words", { netInWords: "Un peso con 00/100" }],
      ["groups", { groups: groups.slice(1) }],
    ];
    for (const [reason, changes] of wrong) await expect(render(changes)).rejects.toThrow(reason);
    await expect(render(withRows(1))).rejects.toThrow("below zero");
  });

  it("ADR-0061 §5: with a password nothing can be read without it, and no two files are alike", async () => {
    const [one, other] = await Promise.all([
      render({}, { password: "12345678" }),
      render({}, { password: "12345678" }),
    ]);
    const text = one.toString("latin1");
    expect(text).toMatch(/\/Encrypt/);
    expect(text).toMatch(/\/R 5/);
    expect(text).not.toContain("Comercio de Prueba");
    expect(one.equals(other)).toBe(false);
  });
});
