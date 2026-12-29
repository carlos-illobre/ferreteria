// RF-RS-05 RF-RS-18 (S14 CTA-4): the income tax was written for a month's pay: once that is another, it is asked again.
import { describe, expect, it } from "vitest";
import { approveReceipt } from "./approveReceipt";
import { correctLine, saveAmounts, saveNews } from "./changeReceipt";
import { sendToReview } from "./moveReceipt";
import { confirm, refusal } from "./payrollFixtures";
import { type Bench, quietNews, receiptBench } from "./receiptFixtures";

interface Started extends Bench {
  id: string;
  write: (amounts: object) => Promise<number>;
  absences: (absences: number) => Promise<number>;
  correct: (line: string, cents: number) => Promise<number>;
}

// A pay on account that can be changed, over or under the one the tax is asked from.
const pay = (cents: number) => ["agreedPay", { as: "gross", cents }] as const;
const started = async (): Promise<Started> => {
  const bench = await receiptBench();
  await confirm(bench.db, pay(200_000_000), { seen: 1 });
  await confirm(bench.db, ["agreedKind", { kind: "onAccount" }]);
  const id = String((await bench.make())[0]);
  return {
    ...{ ...bench, id },
    write: (amounts) => bench.step(id, (write, asked) => saveAmounts(write, { ...asked, amounts })),
    absences: (absences) =>
      bench.step(id, (write, asked) => saveNews(write, { ...asked, news: { ...quietNews, absences } })),
    correct: (line, cents) =>
      bench.step(id, (write, asked) =>
        correctLine(write, { ...asked, correction: { line, written: { cents, reason: "Prueba" } } }),
      ),
  };
};
const gone = { net: null, missing: ["incomeTax"] };

describe("S14 CTA-4: the income tax written for another pay", () => {
  it("RF-RS-18: a pay that changes asks for it again, also under the pay it is asked from; nobody approves the old one", async () => {
    const { db, id, step, read, write } = await started();
    await write({ bonus: 0, incomeTax: 500_000 });
    await step(id, sendToReview);
    await confirm(db, pay(250_000_000), { seen: 2 });
    expect(await read(id)).toMatchObject({
      missing: ["bonus", "incomeTax"],
      askedAmounts: ["bonus", "incomeTax"],
    });
    expect((await read(id)).amounts).toEqual({});
    expect(await refusal(step(id, approveReceipt))).toBe("409 payslip_pending");
  });

  it("RF-RS-18: answering the bonus alone does not make the tax go away without a word; both answered, it is approved", async () => {
    const { db, id, step, read, write } = await started();
    await write({ bonus: 0, incomeTax: 500_000 });
    await step(id, sendToReview);
    await confirm(db, pay(250_000_000), { seen: 2 });
    await write({ bonus: 0 });
    expect(await read(id)).toMatchObject({ ...gone, amounts: { bonus: 0 } });
    await write({ bonus: 0, incomeTax: 700_000 });
    await step(id, approveReceipt);
    expect((await read(id)).amounts).toEqual({ bonus: 0, incomeTax: 700_000 });
  });

  it("RF-RS-13 RF-RS-18: so do the month's news, and what they were put back to is what it was written for", async () => {
    const { read, id, write, absences } = await started();
    await write({ bonus: 0, incomeTax: 500_000 });
    await absences(1);
    expect(await read(id)).toMatchObject({ ...gone, amounts: { bonus: 0 } });
    await absences(0);
    expect(await read(id)).toMatchObject({ missing: [], amounts: { bonus: 0, incomeTax: 500_000 } });
    // «No corresponde», under the pay it is asked from, needs no other answer.
    await write({ bonus: 0, incomeTax: 0 });
    await absences(1);
    expect(await read(id)).toMatchObject({ missing: [], amounts: { bonus: 0 } });
  });

  it("RF-RS-15 RF-RS-26: and another bonus, or a line corrected; written over its own line, too", async () => {
    const { read, id, write, correct } = await started();
    await write({ bonus: 0, incomeTax: 500_000 });
    await write({ bonus: 10_000_000, incomeTax: 500_000 });
    expect(await read(id)).toMatchObject({ ...gone, amounts: { bonus: 10_000_000 } });
    await write({ bonus: 10_000_000, incomeTax: 600_000 });
    await correct("incomeTax", 650_000);
    expect(await read(id)).toMatchObject({ missing: [], amounts: { incomeTax: 600_000 } });
    await correct("basic", 140_000_000);
    expect(await read(id)).toMatchObject(gone);
  });

  it("RF-RS-18: what is only taken off leaves it, and it can still be taken away", async () => {
    const { db, read, id, write } = await started();
    await write({ bonus: 0, incomeTax: 500_000 });
    await confirm(db, ["depositBank", "Otro Banco de Prueba"], { seen: 1 });
    expect((await read(id)).amounts).toEqual({ bonus: 0, incomeTax: 500_000 });
    await write({ bonus: 0 });
    expect(await read(id)).toMatchObject({ missing: [], amounts: { bonus: 0 } });
  });
});
