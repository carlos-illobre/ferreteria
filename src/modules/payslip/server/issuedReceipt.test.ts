// RF-RS-31 RF-RS-34 RF-RS-35 RF-RS-43 RF-RS-44 ADR-0061 §4 §5: what can still happen to an issued receipt, and the PDF of each state.
import { describe, expect, it, vi } from "vitest";
import { correctLine, saveAmounts, saveNews } from "./changeReceipt";
import { markSigned, voidReceipt } from "./issuedReceipt";
import { refusal } from "./payrollFixtures";
import { readReceiptPdf } from "./readReceiptPdf";
import { readReceipts } from "./readReceipts";
import { type Bench, january, quietNews, receiptBench } from "./receiptFixtures";
import * as render from "./renderPayslip";
import { renderPayslip as undrawn } from "./undrawnFixtures";

// Drawing a PDF takes seconds on a busy machine, with coverage.
vi.setConfig({ testTimeout: 30_000 });
vi.mock("./renderPayslip", { spy: true });
const drawNothing = (): void => void vi.mocked(render.renderPayslip).mockImplementationOnce(undrawn);

const voidIt: Parameters<Bench["step"]>[1] = (write, asked) =>
  voidReceipt(write, { ...asked, reason: "Faltaban horas extra" });
const pagesOf = (pdf: Buffer): number => pdf.toString("latin1").match(/\/Type \/Page\b/g)?.length ?? 0;

describe("the signed paper (RF-RS-44)", () => {
  it("RF-RS-44: from the day it was issued to today, and the mark comes off", async () => {
    const bench = await receiptBench();
    drawNothing();
    const id = await bench.issue();
    const sign = (signedOn: unknown): Promise<number> =>
      bench.step(id, (write, asked) => markSigned(write, { ...asked, signedOn }, { today: "2027-01-08" }));
    for (const day of ["2027-01-03", "2027-01-09"])
      expect(await refusal(sign(day))).toBe("409 payslip_day_out");
    await sign("2027-01-08");
    expect(await bench.read(id)).toMatchObject({ signedOn: "2027-01-08", status: "issued" });
    await sign(null);
    expect(await bench.read(id)).toMatchObject({ signedOn: null });
  });
});

describe("voiding (RF-RS-31)", () => {
  it("RF-RS-31: asks why, says «Anulado» across, and the next one says which it takes the place of", async () => {
    const bench = await receiptBench();
    const id = await bench.issue();
    const before = await readReceiptPdf(bench.db, id, january);
    const mute = bench.step(id, (write, asked) => voidReceipt(write, { ...asked, reason: " " }));
    expect(await refusal(mute)).toBe("400 payslip_invalid_value");
    await bench.step(id, voidIt);
    expect(await bench.read(id)).toMatchObject({
      ...{ status: "voided", number: "00000001", voidReason: "Faltaban horas extra", net: 131903164 },
    });
    expect(vi.mocked(render.renderPayslip).mock.lastCall?.[1]).toMatchObject({ stamp: "Anulado" });
    const after = await readReceiptPdf(bench.db, id, january);
    expect([pagesOf(after), after.equals(before)]).toEqual([2, false]);
    expect(await refusal(bench.step(id, voidIt))).toBe("409 payslip_wrong_step");
    // Another can be made in its place, until there is one.
    expect((await bench.read(id)).canMakeAnother).toBe(true);
    drawNothing();
    const next = await bench.issue();
    const [voided, issued] = [await bench.read(id), await bench.read(next)];
    expect([voided.canMakeAnother, issued.canMakeAnother]).toEqual([false, false]);
    expect(await bench.read(next)).toMatchObject({ number: "00000002", replaces: "00000001" });
    expect((await readReceipts(bench.db)).map(({ number }) => number)).toEqual(["00000002", "00000001"]);
  });
});

it("RF-RS-31: the one that takes its place starts with the month's news and amounts, without what was corrected", async () => {
  const bench = await receiptBench();
  const [first = ""] = await bench.make();
  const news = { ...quietNews, absences: 1 };
  await bench.step(first, (write, asked) => saveNews(write, { ...asked, news }));
  const correction = { line: "basic", written: { cents: 100_000_000, reason: "Prueba" } };
  await bench.step(first, (write, asked) => correctLine(write, { ...asked, correction }));
  await bench.step(first, (write, asked) =>
    saveAmounts(write, { ...asked, amounts: { bonus: 0, incomeTax: 100 } }),
  );
  // Issued and voided.
  drawNothing();
  drawNothing();
  await bench.finish(first);
  await bench.step(first, voidIt);
  const [next = ""] = await bench.make();
  expect(await bench.read(next)).toMatchObject({
    ...{ status: "draft", replaces: "00000001", news, amounts: { bonus: 0 } },
    // Written for a pay with what was corrected: it is asked again.
    missing: ["incomeTax"],
  });
  expect((await bench.read(next)).corrections).toEqual({});
});

describe("a draft's PDF (RF-RS-35)", () => {
  it("RF-RS-35: one copy that says it is worth nothing; without a net there is none", async () => {
    const bench = await receiptBench();
    const [id = ""] = await bench.make();
    expect(pagesOf(await readReceiptPdf(bench.db, id, january))).toBe(1);
    expect(vi.mocked(render.renderPayslip).mock.lastCall).toMatchObject([
      { number: null, paidOn: "—", lastDeposit: "—" },
      { stamp: "Borrador, sin valor", copies: ["Sin valor"] },
    ]);
    // Nor with the deductions over the pay (RF-RS-65).
    const nothing = { line: "basic", written: { cents: 0, reason: "Prueba" } };
    const tax = { line: "incomeTax", written: { cents: 900_000_000, reason: "Prueba" } };
    for (const correction of [nothing, tax])
      await bench.step(id, (write, asked) => correctLine(write, { ...asked, correction }));
    expect(await refusal(readReceiptPdf(bench.db, id, january))).toBe("409 payslip_net_below_zero");
    const lacking = await receiptBench({ isSettled: false });
    const [other = ""] = await lacking.make();
    expect(await refusal(readReceiptPdf(lacking.db, other, january))).toBe("409 payslip_pending");
    expect(await refusal(readReceiptPdf(lacking.db, "none", january))).toBe("404 payslip_not_found");
  });
});
