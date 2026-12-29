// RF-RS-05 RF-RS-15 (S14 CTA-4): the yearly bonus, vacations and the final settlement were written for a pay and some dates: once those
// are others, they are asked again.
import { describe, expect, it } from "vitest";
import { approveReceipt } from "./approveReceipt";
import { recalculate, saveAmounts, saveNews } from "./changeReceipt";
import { issueReceipt } from "./issueReceipt";
import { listPending } from "./listPending";
import { sendToReview } from "./moveReceipt";
import { confirm, employee, inWrite, refusal, requireMail } from "./payrollFixtures";
import { type Bench, payment, quietNews, receiptBench, today } from "./receiptFixtures";
import { saveEmployee } from "./saveEmployee";

interface Started extends Bench {
  id: string;
  write: (amounts: object) => Promise<number>;
  // Changes the employee's dates, from the version given.
  dates: (seen: number, data: { startedOn?: string; leftOn?: string | null }) => Promise<number>;
}

const started = async (): Promise<Started> => {
  const bench = await receiptBench({ isBonusSaid: false });
  const id = String((await bench.make())[0]);
  return {
    ...{ ...bench, id },
    write: (amounts) => bench.step(id, (write, asked) => saveAmounts(write, { ...asked, amounts })),
    dates: (seen, data) =>
      inWrite(bench.db, (write) =>
        saveEmployee(
          write,
          { id: "ana", seen, data: { ...employee, ...data } },
          { openFrom: null, requireMail },
        ),
      ),
  };
};
const gross = (cents: number) => ["agreedPay", { as: "gross", cents }] as const;

describe("S14 CTA-4: an amount written for something that changed", () => {
  it("RF-RS-15: a salary that doubles after the bonus asks for it again: the old one is never approved", async () => {
    const { db, id, step, read, write } = await started();
    await confirm(db, gross(200_000_000), { seen: 1 });
    await confirm(db, ["agreedKind", { kind: "onAccount" }]);
    await write({ bonus: 100_000_000 });
    await step(id, sendToReview);
    expect(await read(id)).toMatchObject({ missing: [], amounts: { bonus: 100_000_000 } });
    await confirm(db, gross(400_000_000), { seen: 2 });
    expect(await read(id)).toMatchObject({
      ...{ missing: ["bonus"], amounts: {}, isOutdated: true },
      askedAmounts: ["bonus"],
    });
    expect(await refusal(step(id, approveReceipt))).toBe("409 payslip_pending");
    await step(id, recalculate);
    expect(await read(id)).toMatchObject({ net: null, amounts: {}, isOutdated: false });
    await write({ bonus: 200_000_000, incomeTax: 0 });
    await step(id, approveReceipt);
    expect((await read(id)).amounts).toEqual({ bonus: 200_000_000, incomeTax: 0 });
  });

  it("RF-RS-15: a start corrected to later in the half-year asks for the bonus again, also a «No corresponde»", async () => {
    const { id, read, write, dates } = await started();
    for (const [seen, bonus] of [[1, 75_000_000] as const, [3, 0] as const]) {
      await dates(seen, { startedOn: "2025-07-01" });
      await write({ bonus });
      expect((await read(id)).amounts).toEqual({ bonus });
      await dates(seen + 1, { startedOn: "2026-10-01" });
      expect(await read(id)).toMatchObject({ missing: ["bonus"], amounts: {} });
    }
  });

  it("RF-RS-05 RF-RS-15: another leaving day asks for the bonus, vacations and both amounts of the settlement again", async () => {
    const { id, step, read, write, dates } = await started();
    await dates(1, { leftOn: "2026-12-10" });
    await step(id, (trx, asked) => saveNews(trx, { ...asked, news: { ...quietNews, vacationDays: 5 } }));
    const amounts = { bonus: 60_000_000, vacation: 100, finalPay: 200, finalPayFree: 300 };
    await write(amounts);
    expect(await read(id)).toMatchObject({ missing: [], amounts });
    await dates(2, { leftOn: "2026-12-28" });
    const missing = ["bonus", "vacation", "finalPay", "finalPayFree"];
    expect(await read(id)).toMatchObject({ missing, amounts: {} });
    // Put back as it was, they were written for that.
    await dates(3, { leftOn: "2026-12-10" });
    expect(await read(id)).toMatchObject({ missing: [], amounts });
    // With no settlement in the month, theirs do not go away without a word.
    await dates(4, { leftOn: "2027-01-15" });
    expect(await read(id)).toMatchObject({
      ...{ problems: ["amounts"], askedAmounts: missing },
      amounts: { finalPay: 200, finalPayFree: 300 },
    });
  });

  it("RF-RS-25: one already approved is not issued with the old amount", async () => {
    const { id, step, write, dates } = await started();
    await write({ bonus: 75_000_000 });
    await step(id, sendToReview);
    await step(id, approveReceipt);
    await dates(1, { leftOn: "2027-01-20" });
    const issued = step(id, (trx, asked) => issueReceipt(trx, { ...asked, payment }, { today }));
    expect(await refusal(issued)).toBe("409 payslip_pending");
  });

  it("RF-RS-15: what is not of that, and a base nobody had loaded, leave it as it was written", async () => {
    const { db, id, step, read, write, dates } = await started();
    await db.deleteFrom("payslip_setting").where("setting", "=", "bases").execute();
    await write({ bonus: 75_000_000, incomeTax: 500 });
    await dates(1, {});
    await confirm(db, ["depositBank", "Otro Banco de Prueba"], { seen: 1 });
    await step(id, (trx, asked) => saveNews(trx, { ...asked, news: { ...quietNews, absences: 1 } }));
    // Their absence changes what the tax was written for.
    expect(await read(id)).toMatchObject({ missing: ["incomeTax"], amounts: { bonus: 75_000_000 } });
  });

  it("RF-RS-61: the list of what is missing does not count the old amount", async () => {
    const { db, write, dates } = await started();
    await db.deleteFrom("payslip_setting").where("setting", "=", "bases").execute();
    const missing = async (): Promise<string[]> =>
      (await listPending(db, { month: "2026-12", today: "2026-12" })).map(({ setting }) => setting);
    await write({ bonus: 240_000_000 });
    expect(await missing()).toContain("bases");
    await dates(1, { leftOn: "2027-01-20" });
    expect(await missing()).not.toContain("bases");
  });

  it("ADR-0061 §4: a page from before the change cannot send the old amount along with another one", async () => {
    const { id, read, write, dates } = await started();
    await write({ bonus: 75_000_000 });
    await dates(1, { leftOn: "2027-01-20" });
    expect(await refusal(write({ bonus: 75_000_000, incomeTax: 500 }))).toBe("409 payslip_changed");
    await write({ incomeTax: 500 });
    expect((await read(id)).amounts).toEqual({ incomeTax: 500 });
    // On its own, it is written again: it was still right. The tax was written without knowing it.
    await write({ bonus: 75_000_000, incomeTax: 500 });
    expect(await read(id)).toMatchObject({ missing: ["incomeTax"], amounts: { bonus: 75_000_000 } });
    await write({ bonus: 75_000_000, incomeTax: 600 });
    expect(await read(id)).toMatchObject({ missing: [], amounts: { bonus: 75_000_000, incomeTax: 600 } });
  });
});
