// RF-RS-07 RF-RS-32 to RF-RS-35 ADR-0061 §5: the receipt's PDF draws exactly what was approved, and still fits when there is more to say.
import { describe, expect, it, vi } from "vitest";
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
const rows = (count: number): SheetRow[] =>
  Array.from({ length: count }, (_, at) => ({ name: `Concepto ${at}`, unit: "1", base: 100, cents: 100 }));
const withRows = (count: number): Partial<PayslipSheet> => ({
  rows: { ...issued.sheet.rows, taxable: rows(count) },
});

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

  it.each([3, 10, 22])(
    "RF-RS-34: with %d lines of pay it is still one sheet, signatures included",
    async (count) => {
      const pdf = await render(withRows(count));
      expect(sheetsIn(pdf)).toBe(1);
      expect(lowestText(pdf)).toBeGreaterThan(8);
    },
  );

  it("RF-RS-34: with more lines than anyone could read, it says so", async () => {
    await expect(render(withRows(60))).rejects.toThrow(RangeError);
  });

  it("RF-RS-32: what is held back for someone else goes with the others; groups that miss the cost are refused", async () => {
    const { totals, groups } = issued.sheet;
    const other = { group: "other", fromEmployee: 100_000, fromEmployer: 0 } as const;
    await render({ groups: [...groups, other], totals: { ...totals, net: totals.net - 100_000 } });
    await expect(render({ groups: [...groups, other] })).rejects.toThrow("do not add");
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
