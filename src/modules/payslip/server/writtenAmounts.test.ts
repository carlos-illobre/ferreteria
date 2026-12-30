// RF-RS-04 RF-RS-05 RF-RS-18: an amount somebody wrote is on the receipt, or it is said that it cannot be: it never goes away on its own.
import { describe, expect, it } from "vitest";
import { approveReceipt } from "./approveReceipt";
import { saveAmounts, saveNews } from "./changeReceipt";
import { sendToReview } from "./moveReceipt";
import { confirm, refusal } from "./payrollFixtures";
import { type Bench, quietNews, receiptBench } from "./receiptFixtures";

const started = async (): Promise<Bench & { id: string; write: (amounts: object) => Promise<number> }> => {
  const bench = await receiptBench();
  const id = String((await bench.make())[0]);
  const write = (amounts: object): Promise<number> =>
    bench.step(id, (write, asked) => saveAmounts(write, { ...asked, amounts: { bonus: 0, ...amounts } }));
  return { ...bench, id, write };
};

it("RF-RS-61: a receipt already started without the name of the health insurer is approved as it was", async () => {
  const bench = await receiptBench();
  await bench.db.deleteFrom("payslip_setting").where("setting", "=", "healthInsurer").execute();
  const id = String((await bench.make())[0]);
  await bench.step(id, sendToReview);
  await bench.step(id, approveReceipt);
  expect((await bench.read(id)).lines).toContainEqual(
    expect.objectContaining({ id: "health", name: "Obra social" }),
  );
});

describe("an amount written by hand", () => {
  it("RF-RS-18: the income tax is taken off also under the pay it is asked from; an absence asks for it again, also under that pay", async () => {
    const { db, read, step, write, id } = await started();
    const before = Number((await read(id)).net);
    await write({ incomeTax: 500_000 });
    expect(await read(id)).toMatchObject({
      net: before - 500_000,
      amounts: { bonus: 0, incomeTax: 500_000 },
    });
    expect((await read(id)).lines).toContainEqual(
      expect.objectContaining({ id: "incomeTax", cents: 500_000 }),
    );
    await write({});
    expect((await read(id)).net).toBe(before);
    // Asked for from the pay of a month without news; with an absence the pay is under it.
    const { totals } = await read(id);
    await confirm(db, ["incomeTaxFrom", Number(totals?.gross)], { seen: 1 });
    await write({ incomeTax: 500_000 });
    await step(id, (trx, asked) => saveNews(trx, { ...asked, news: { ...quietNews, absences: 1 } }));
    expect(await read(id)).toMatchObject({
      ...{ net: null, missing: ["incomeTax"], amounts: { bonus: 0 } },
      askedAmounts: ["bonus", "incomeTax"],
    });
    await write({ incomeTax: 500_000 });
    expect((await read(id)).lines).toContainEqual(
      expect.objectContaining({ id: "incomeTax", cents: 500_000 }),
    );
  });

  it("RF-RS-64: the cash shortage and the kilometres, only of somebody whose tasks have them", async () => {
    const { read, write, id } = await started();
    for (const amounts of [{ cashShortage: 100 }, { driving: 100 }, { driving: 0 }])
      expect(await refusal(write(amounts))).toBe("409 payslip_impossible");
    expect(await read(id)).toMatchObject({ amounts: { bonus: 0 }, version: 1 });
  });

  it("RF-RS-64: if the task goes away later, the receipt says that its amount has no place, until it is taken off", async () => {
    const { db, read, step, write, id } = await started();
    await confirm(db, ["drivesFar", true], { seen: 1 });
    await write({ driving: 5_000_000 });
    await step(id, sendToReview);
    await confirm(db, ["drivesFar", false], { seen: 2 });
    expect(await read(id)).toMatchObject({ problems: ["amounts"], isOutdated: true });
    expect(await refusal(step(id, approveReceipt))).toBe("409 payslip_impossible");
    await write({});
    await step(id, approveReceipt);
    expect(await read(id)).toMatchObject({ status: "approved", net: 131903164 });
  });
});
