// RF-RS-04 RF-RS-05 RF-RS-13 RF-RS-15 (S14 CTA-1): a receipt with what is not paid every month: the yearly bonus and vacations.
import { describe, expect, it } from "vitest";
import { approveReceipt } from "./approveReceipt";
import { saveAmounts, saveNews } from "./changeReceipt";
import { listPending } from "./listPending";
import { sendToReview } from "./moveReceipt";
import { refusal } from "./payrollFixtures";
import { type Bench, quietNews, receiptBench } from "./receiptFixtures";

const started = async (): Promise<Bench & { id: string }> => {
  const bench = await receiptBench();
  return { ...bench, id: String((await bench.make())[0]) };
};
const newsOf =
  (news: unknown): Parameters<Bench["step"]>[1] =>
  (write, asked) =>
    saveNews(write, { ...asked, news });

describe("what is not paid every month (S14 CTA-1)", () => {
  const amounts =
    (given: unknown): Parameters<Bench["step"]>[1] =>
    (write, asked) =>
      saveAmounts(write, { ...asked, amounts: given });

  it("RF-RS-04 RF-RS-15: December is not approved until the yearly bonus is written or does not apply", async () => {
    const bench = await receiptBench({ isBonusSaid: false });
    const [id = ""] = await bench.make();
    expect(await bench.read(id)).toMatchObject({ net: null, missing: ["bonus"], askedAmounts: ["bonus"] });
    await bench.step(id, sendToReview);
    expect(await refusal(bench.step(id, approveReceipt))).toBe("409 payslip_pending");
    await bench.step(id, amounts({ bonus: 75_000_000 }));
    const { totals, lines } = await bench.read(id);
    expect(lines).toContainEqual(expect.objectContaining({ id: "bonus", how: "Lo pone el contador" }));
    // 1.319.031,64 and what is left of 750.000 after 11 %, 3 %, 3 %, 2 % and 0,5 %.
    expect(totals?.net).toBe(131_903_164 + 75_000_000 - 14_625_000);
    await bench.step(id, approveReceipt);
  });

  it("RF-RS-13 RF-RS-15: with days of vacation it waits for their pay; with other days, again", async () => {
    const { step, read, id } = await started();
    await step(id, newsOf({ ...quietNews, vacationDays: 7 }));
    expect(await read(id)).toMatchObject({ net: null, missing: ["vacation"] });
    await step(id, amounts({ bonus: 0, vacation: 2_000_000 }));
    expect(await read(id)).toMatchObject({ missing: [], amounts: { bonus: 0, vacation: 2_000_000 } });
    // Something else that happened leaves it as it was written.
    await step(id, newsOf({ ...quietNews, vacationDays: 7, absences: 1 }));
    expect((await read(id)).amounts).toEqual({ bonus: 0, vacation: 2_000_000 });
    await step(id, newsOf({ ...quietNews, vacationDays: 14 }));
    expect(await read(id)).toMatchObject({ net: null, missing: ["vacation"], amounts: { bonus: 0 } });
    await step(id, newsOf(quietNews));
    expect(await read(id)).toMatchObject({ net: 131903164, missing: [] });
    expect(await refusal(step(id, amounts({ bonus: 0, vacation: 0 })))).toBe("409 payslip_impossible");
  });

  it("RF-RS-13: a page or a receipt from before vacations were asked says there were none", async () => {
    const { step, read, id, db } = await started();
    const before = Object.fromEntries(Object.entries(quietNews).filter(([id]) => id !== "vacationDays"));
    await db
      .updateTable("payslip_receipt")
      .set({ news: JSON.stringify(before) })
      .execute();
    expect((await read(id)).news).toEqual(quietNews);
    await step(id, newsOf(before));
    expect((await read(id)).news).toEqual(quietNews);
  });

  it("RF-RS-61: what the month's bonus makes necessary is on the list of what is missing", async () => {
    const { step, read, id, db } = await started();
    await db.deleteFrom("payslip_setting").where("setting", "=", "bases").execute();
    const missing = async (): Promise<string[]> =>
      (await listPending(db, { month: "2026-12", today: "2026-12" })).map(({ setting }) => setting);
    expect(await missing()).toEqual([]);
    await step(id, amounts({ bonus: 240_000_000 }));
    expect((await read(id)).pending).toEqual(["bases"]);
    expect(await missing()).toEqual(["bases"]);
  });
});
