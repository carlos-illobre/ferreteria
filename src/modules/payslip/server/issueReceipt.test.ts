// RF-RS-12 RF-RS-28 to RF-RS-30 RF-RS-41 ADR-0061 §4 §5: an issued receipt is closed: its number, its dates and its picture.
import { describe, expect, it, vi } from "vitest";
import { approveReceipt } from "./approveReceipt";
import { recalculate, saveNews } from "./changeReceipt";
import { issueReceipt } from "./issueReceipt";
import { sendToReview } from "./moveReceipt";
import { business, confirm, employee, refusal, requireMail } from "./payrollFixtures";
import { readReceiptPdf } from "./readReceiptPdf";
import { type Bench, january, payment, quietNews, receiptBench, today } from "./receiptFixtures";
import * as render from "./renderPayslip";
import { saveBusiness } from "./saveBusiness";
import { saveEmployee } from "./saveEmployee";
import { renderPayslip as undrawn } from "./undrawnFixtures";

// Drawing a PDF takes seconds on a busy machine, with coverage.
vi.setConfig({ testTimeout: 30_000 });
vi.mock("./renderPayslip", { spy: true });

const approved = async (month?: string): Promise<Bench & { id: string }> => {
  const bench = await receiptBench();
  const id = String((await bench.make(month))[0]);
  await bench.step(id, sendToReview);
  await bench.step(id, approveReceipt);
  return { ...bench, id };
};
const issueWith =
  (changes: object = {}, day = today): Parameters<Bench["step"]>[1] =>
  (write, asked) =>
    issueReceipt(write, { ...asked, payment: { ...payment, ...changes } }, { today: day });
const pagesOf = (pdf: Buffer): number => pdf.toString("latin1").match(/\/Type \/Page\b/g)?.length ?? 0;

describe("issuing", () => {
  it("RF-RS-28 RF-RS-29: takes the next number, the server's day, and keeps the sheet with its PDF", async () => {
    const { step, read, db, id } = await approved();
    // It says which it would be; once it has it, it does not.
    expect(await read(id)).toMatchObject({ number: null, nextNumber: "00000001" });
    await step(id, issueWith());
    expect((await read(id)).nextNumber).toBeNull();
    expect(await read(id)).toMatchObject({
      ...{ status: "issued", number: "00000001", issuedOn: today, signedOn: null, pending: [] },
    });
    const { sheet } = await db.selectFrom("payslip_receipt").select("sheet").executeTakeFirstOrThrow();
    expect(JSON.parse(String(sheet))).toMatchObject({
      ...{ number: "00000001", issuedOn: "04/01/2027", month: "Diciembre", year: "2026" },
      employee: {
        ...{ name: "Ejemplo, Ana", startedOn: "01/12/2021", seniority: "5 años" },
        category: "Vendedor B · Empleados de Comercio, CCT 130/75",
        hours: "48 horas por semana",
      },
      ...{ paidAt: business.paymentPlace, paidOn: "04/01/2027" },
      lastDeposit: "10/12/2026 · período 11/2026 · Banco de Prueba",
      totals: { net: 131903164 },
    });
    // RF-RS-41: two alike, one to sign and the employee's.
    expect(pagesOf(await readReceiptPdf(db, id, january))).toBe(2);
  });

  it("RF-RS-28: numbers go one after another in each business", async () => {
    const bench = await receiptBench();
    vi.mocked(render.renderPayslip).mockImplementationOnce(undrawn).mockImplementationOnce(undrawn);
    await bench.issue();
    const second = await bench.issue("2027-01");
    expect((await bench.read(second)).number).toBe("00000002");
    const other = { ...business, taxId: "30-00000002-3" };
    await bench.run((write) => saveBusiness(write, { id: "other", seen: null, data: other }));
    const moved = { ...employee, businessId: "other", taxId: "20-00000002-8", email: null };
    await bench.run((write) =>
      saveEmployee(write, { id: "bruno", seen: null, data: moved }, { openFrom: null, requireMail }),
    );
    const [id = ""] = await bench.make("2026-12", "bruno");
    await bench.step(id, sendToReview);
    // Nobody filled in the other business's data.
    expect(await refusal(bench.step(id, approveReceipt))).toBe("409 payslip_pending");
  });

  it("RF-RS-28: two people at once: one receipt, one number", async () => {
    const { run, read, id } = await approved();
    const { version: seen } = await read(id);
    const both = await Promise.allSettled([1, 2].map(() => run((write) => issueWith()(write, { id, seen }))));
    expect(both.map(({ status }) => status).sort()).toEqual(["fulfilled", "rejected"]);
    expect((await read(id)).number).toBe("00000001");
  });

  it("RF-RS-25: only what is approved, and as it was approved", async () => {
    const { step, db, id } = await approved();
    await confirm(db, ["dues", { unionRate: 0, federationRate: 50 }], { seen: 1 });
    expect(await refusal(step(id, issueWith()))).toBe("409 payslip_outdated");
    await step(id, recalculate);
    expect(await refusal(step(id, issueWith()))).toBe("409 payslip_wrong_step");
  });

  it("RF-RS-29 RNF-30: neither a payment nor a deposit that has not happened, nor one of a month to come", async () => {
    const { step, read, id } = await approved();
    const { lastDeposit } = payment;
    for (const [changes, code] of [
      [{ paidOn: "2027-01-05" }, "409 payslip_day_out"],
      [{ lastDeposit: { ...lastDeposit, on: "2027-01-05" } }, "409 payslip_day_out"],
      [{ lastDeposit: { ...lastDeposit, month: "2027-01" } }, "400 payslip_invalid_value"],
    ] as const)
      expect(await refusal(step(id, issueWith(changes)))).toBe(code);
    expect(await read(id)).toMatchObject({ status: "approved", number: null });
  });

  it("RF-RS-29: nor another year's by mistake: paid before the month, or a deposit a year or more behind; a few months late, yes", async () => {
    const { step, id } = await approved();
    const { lastDeposit } = payment;
    for (const changes of [
      { paidOn: "2026-01-04" },
      { paidOn: "2026-11-30" },
      { lastDeposit: { ...lastDeposit, month: "2025-12" } },
      { lastDeposit: { on: "2025-12-31", month: "2025-11" } },
    ])
      expect(await refusal(step(id, issueWith(changes)))).toBe("409 payslip_day_out");
    await step(id, issueWith({ paidOn: "2026-12-01", lastDeposit: { on: "2026-05-10", month: "2026-01" } }));
  });

  it("RF-RS-30: nor one before the first month of the business they are in now", async () => {
    const { step, db, id } = await approved();
    await db.updateTable("payslip_business").set({ first_month: "2027-01" }).execute();
    expect(await refusal(step(id, issueWith()))).toBe("409 payslip_month_out");
  });

  it("ADR-0061 §4: if the PDF fails nothing is issued, and the number is still free", async () => {
    const { step, read, id } = await approved();
    vi.mocked(render.renderPayslip).mockRejectedValueOnce(new Error("no ink"));
    await expect(step(id, issueWith())).rejects.toThrow("no ink");
    expect(await read(id)).toMatchObject({ status: "approved", number: null });
    await step(id, issueWith());
    expect((await read(id)).number).toBe("00000001");
  });

  it("RF-RS-12: closed: nothing changes it, and it does not change with the data", async () => {
    const bench = await receiptBench();
    const { step, read, db, run } = bench;
    const id = await bench.issue();
    const [before, pdf] = [await read(id), await readReceiptPdf(db, id, january)];
    const change = step(id, (write, asked) => saveNews(write, { ...asked, news: quietNews }));
    expect(await refusal(change)).toBe("409 payslip_wrong_step");
    const renamed = { ...employee, name: "Otro, Nombre" };
    await run((write) =>
      saveEmployee(write, { id: "ana", seen: 1, data: renamed }, { openFrom: "2027-01", requireMail }),
    );
    await confirm(db, ["dues", { unionRate: 0, federationRate: 50 }], { seen: 1, from: "2027-01" });
    expect(await read(id)).toEqual(before);
    expect((await readReceiptPdf(db, id, january)).equals(pdf)).toBe(true);
  });
});
