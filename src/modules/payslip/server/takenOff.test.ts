// RF-RS-04 RF-RS-05 RF-RS-31 (S14 CTA-5): amounts whose line the month no longer has are taken off one at a time, and a receipt made in
// place of a voided one does not bring them.
import { describe, expect, it, vi } from "vitest";
import { approveReceipt } from "./approveReceipt";
import { correctLine, saveAmounts } from "./changeReceipt";
import { issueReceipt } from "./issueReceipt";
import { deleteDraft, sendToReview } from "./moveReceipt";
import { employee, inWrite, refusal, requireMail } from "./payrollFixtures";
import { type Bench, payment, receiptBench, today } from "./receiptFixtures";
import { saveEmployee } from "./saveEmployee";
import { voidReceipt } from "./issuedReceipt";

vi.mock("./renderPayslip", () => import("./undrawnFixtures"));

interface Leaving extends Bench {
  id: string;
  write: (id: string, amounts: object) => Promise<number>;
  leave: (seen: number, leftOn: string | null) => Promise<number>;
}

const written = { bonus: 100, finalPay: 200, finalPayFree: 300 };
const left = { finalPay: 200, finalPayFree: 300 };

// Somebody who leaves in December, with every amount written.
const leaving = async (): Promise<Leaving> => {
  const bench = await receiptBench({ isBonusSaid: false });
  const leave: Leaving["leave"] = (seen, leftOn) =>
    inWrite(bench.db, (write) =>
      saveEmployee(
        write,
        { id: "ana", seen, data: { ...employee, leftOn } },
        { openFrom: null, requireMail },
      ),
    );
  const write: Leaving["write"] = (id, amounts) =>
    bench.step(id, (trx, asked) => saveAmounts(trx, { ...asked, amounts }));
  await leave(1, "2026-12-20");
  const id = String((await bench.make())[0]);
  await write(id, written);
  return { ...bench, id, write, leave };
};

const issue = async ({ step }: Bench, id: string): Promise<void> => {
  await step(id, sendToReview);
  await step(id, approveReceipt);
  await step(id, (write, asked) => issueReceipt(write, { ...asked, payment }, { today }));
};

describe("S14 CTA-5: both amounts of a settlement that is no longer in the month", () => {
  it.each([null, "2027-01-15"])(
    "RF-RS-04: the last day is now %s: one, then the other, and it is issued",
    async (day) => {
      const bench = await leaving();
      const { id, read, write, leave } = bench;
      await leave(2, day);
      expect(await read(id)).toMatchObject({ problems: ["amounts"], amounts: left });
      await write(id, { finalPayFree: 300 });
      expect(await read(id)).toMatchObject({ problems: ["amounts"], amounts: { finalPayFree: 300 } });
      await write(id, {});
      expect(await read(id)).toMatchObject({ problems: [], missing: ["bonus"], amounts: {} });
      await write(id, { bonus: 0 });
      await issue(bench, id);
      expect(await read(id)).toMatchObject({ status: "issued", amounts: { bonus: 0 } });
    },
  );

  it("RF-RS-04: nothing new is written for a line that is not there, nor is one left there changed", async () => {
    const { id, write, leave } = await leaving();
    await leave(2, null);
    expect(await refusal(write(id, { finalPay: 201, finalPayFree: 300 }))).toBe("409 payslip_impossible");
    expect(await refusal(write(id, { ...left, driving: 0 }))).toBe("409 payslip_impossible");
  });

  it("RF-RS-26: they also come off with one of them corrected by hand", async () => {
    const { id, read, step, write, leave } = await leaving();
    const line = { line: "finalPay", written: { cents: 250, reason: "Prueba" } };
    await step(id, (trx, asked) => correctLine(trx, { ...asked, correction: line }));
    await leave(2, null);
    await write(id, { finalPay: 200 });
    await write(id, {});
    await step(id, (trx, asked) => correctLine(trx, { ...asked, correction: { ...line, written: null } }));
    expect(await read(id)).toMatchObject({ problems: [], missing: ["bonus"], corrections: {} });
  });

  it("RF-RS-31: the one made after voiding does not bring them, nor another after deleting its draft", async () => {
    const bench = await leaving();
    const { id, make, read, step, write, leave } = bench;
    await issue(bench, id);
    await step(id, (trx, asked) => voidReceipt(trx, { ...asked, reason: "Sigue trabajando" }));
    await leave(2, null);
    const clean = { problems: [], missing: ["bonus"], amounts: {}, replaces: "00000001" };
    const [draft = ""] = await make();
    expect(await read(draft)).toMatchObject(clean);
    await step(draft, deleteDraft);
    const [next = ""] = await make();
    expect(await read(next)).toMatchObject(clean);
    await write(next, { bonus: 0 });
    await issue(bench, next);
    expect(await read(next)).toMatchObject({ status: "issued", number: "00000002" });
  });

  it("RF-RS-31: with the settlement still in the month, they come as they were", async () => {
    const bench = await leaving();
    const { id, make, read, step, write } = bench;
    await write(id, { ...written, incomeTax: 50 });
    await issue(bench, id);
    await step(id, (trx, asked) => voidReceipt(trx, { ...asked, reason: "La fecha estaba mal" }));
    const [next = ""] = await make();
    expect(await read(next)).toMatchObject({ missing: [], amounts: { ...written, incomeTax: 50 } });
  });
});
