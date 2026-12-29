// RF-RS-04 RF-RS-13 RF-RS-18 RF-RS-25 to RF-RS-27 RF-RS-62 ADR-0061 §4: what is written before issuing, and the way to approved.
import { describe, expect, it } from "vitest";
import type { ReceiptDetail, ReceiptLine } from "../shared/receiptViews";
import { approveReceipt } from "./approveReceipt";
import { correctLine, recalculate, saveAmounts, saveNews } from "./changeReceipt";
import { backToDraft, sendToReview } from "./moveReceipt";
import { confirm, refusal } from "./payrollFixtures";
import { openReceipt } from "./openReceipt";
import { type Bench, quietNews, receiptBench } from "./receiptFixtures";
import { writeReceipt } from "./writeReceipt";

const started = async (options?: { isSettled: boolean }): Promise<Bench & { id: string }> => {
  const bench = await receiptBench(options);
  return { ...bench, id: String((await bench.make())[0]) };
};
const newsOf =
  (news: unknown): Parameters<Bench["step"]>[1] =>
  (write, asked) =>
    saveNews(write, { ...asked, news });
const correct =
  (line: string, written: unknown): Parameters<Bench["step"]>[1] =>
  (write, asked) =>
    correctLine(write, { ...asked, correction: { line, written } });
const statusOf = async ({ read, id }: Bench & { id: string }): Promise<string> => (await read(id)).status;

describe("what happened in the month", () => {
  it("RF-RS-13: an absence lowers the net", async () => {
    const { step, read, id } = await started();
    const before = Number((await read(id)).net);
    await step(id, newsOf({ ...quietNews, absences: 1 }));
    const after = await read(id);
    expect(after.net).toBeLessThan(before);
    expect(after).toMatchObject({ version: 2, status: "draft", isOutdated: false, news: { absences: 1 } });
    expect(after.lines?.find((line) => line.unit === "1 día")?.cents).toBeLessThan(0);
  });

  it("RF-RS-65 RNF-30: what cannot be true is not kept", async () => {
    const { step, read, id } = await started();
    for (const [news, code] of [
      [{ ...quietNews, absences: 31 }, "409 payslip_impossible"],
      [{ ...quietNews, absences: 1.5 }, "400 payslip_invalid_value"],
      [{ absences: 1 }, "400 payslip_invalid_value"],
    ] as const)
      expect(await refusal(step(id, newsOf(news)))).toBe(code);
    expect(await read(id)).toMatchObject({ version: 1, news: quietNews });
  });
});

describe("what nobody works out here (RF-RS-04)", () => {
  it("RF-RS-04 RF-RS-64: without its amount there is no net and nobody approves; zero is an answer", async () => {
    const bench = await started();
    const { step, read, id, db } = bench;
    await confirm(db, ["drivesFar", true], { seen: 1 });
    await step(id, recalculate);
    expect(await read(id)).toMatchObject({ net: null, missing: ["driving"], pending: [] });
    await step(id, sendToReview);
    expect(await refusal(step(id, approveReceipt))).toBe("409 payslip_pending");
    const amounts = (given: unknown): Promise<number> =>
      step(id, (write, asked) => saveAmounts(write, { ...asked, amounts: given }));
    expect(await refusal(amounts({ prize: 1 }))).toBe("400 payslip_invalid_value");
    await amounts({ bonus: 0, driving: 0 });
    expect(await read(id)).toMatchObject({ missing: [], amounts: { bonus: 0, driving: 0 }, net: 131903164 });
    await step(id, approveReceipt);
    expect(await statusOf(bench)).toBe("approved");
  });
});

describe("correcting a line (RF-RS-26)", () => {
  it("RF-RS-26: keeps what was worked out, who wrote over it and why; what depends on it follows; and it goes back", async () => {
    const { step, read, id } = await started();
    const before = await read(id);
    await step(id, correct("basic", { cents: 100_000_000, reason: "La categoría es otra" }));
    const after = await read(id);
    const deductionsOf = ({ totals }: ReceiptDetail): number => Number(totals?.deductions);
    expect(after.corrections).toEqual({
      basic: { cents: 100_000_000, reason: "La categoría es otra", by: "user-ana", at: expect.any(String) },
    });
    const [was] = before.lines as ReceiptLine[];
    expect(was).toMatchObject({ id: "basic", cents: was?.calculated });
    expect(after.lines).toContainEqual({ ...was, cents: 100_000_000 });
    expect(deductionsOf(after)).toBeLessThan(deductionsOf(before));
    await step(id, correct("basic", null));
    expect(await read(id)).toMatchObject({ corrections: {}, net: before.net });
  });

  it("RF-RS-26 RF-RS-65: asks for a reason, a line that is there and its own sign", async () => {
    const { step, id } = await started();
    for (const [line, written, code] of [
      ["basic", { cents: 1, reason: " " }, "400 payslip_invalid_value"],
      ["basic", { cents: 1 }, "400 payslip_invalid_value"],
      ["nothing", { cents: 1, reason: "Porque sí" }, "409 payslip_impossible"],
      ["basic", { cents: -1, reason: "Porque sí" }, "409 payslip_impossible"],
    ] as const)
      expect(await refusal(step(id, correct(line, written)))).toBe(code);
  });
});

describe("ADR-0061 §4: two people at once", () => {
  it("ADR-0061 §4: the one who opened it before somebody else wrote does not write over them", async () => {
    const { run, step, id } = await started();
    const late = run(async (write) => {
      const opened = await openReceipt(write, { id, seen: 1 }, "change");
      await writeReceipt(write, opened);
      return writeReceipt(write, opened);
    });
    expect(await refusal(late)).toBe("409 payslip_changed");
    await step(id, recalculate);
  });
});

describe("the steps (RF-RS-25, RF-RS-27)", () => {
  it("RF-RS-27: something changed after it was approved goes back to «para revisar», and has to be approved again", async () => {
    const bench = await started();
    const { step, id } = bench;
    await step(id, sendToReview);
    expect(await statusOf(bench)).toBe("review");
    await step(id, approveReceipt);
    await step(id, newsOf({ ...quietNews, holidays: 1 }));
    expect(await statusOf(bench)).toBe("review");
    await step(id, approveReceipt);
    await step(id, backToDraft);
    expect(await statusOf(bench)).toBe("draft");
  });

  it("RF-RS-25: a step that does not follow is refused, and so is a version nobody has any more", async () => {
    const { step, run, id } = await started();
    for (const one of [approveReceipt, backToDraft])
      expect(await refusal(step(id, one))).toBe("409 payslip_wrong_step");
    await step(id, sendToReview);
    expect(await refusal(step(id, sendToReview))).toBe("409 payslip_wrong_step");
    expect(await refusal(run((write) => approveReceipt(write, { id, seen: 1 })))).toBe("409 payslip_changed");
    expect(await refusal(run((write) => approveReceipt(write, { id: "none", seen: 1 })))).toBe(
      "404 payslip_not_found",
    );
  });

  it("RF-RS-62: with anything only proposed nobody approves", async () => {
    const { step, id } = await started({ isSettled: false });
    await step(id, sendToReview);
    expect(await refusal(step(id, approveReceipt))).toBe("409 payslip_pending");
  });

  it("CU-26 ADR-0061 §4: data changed since it was worked out: it says so, is not approved, and keeps what was corrected", async () => {
    const { step, read, id, db } = await started();
    await step(id, correct("basic", { cents: 100_000_000, reason: "Acordado así" }));
    await step(id, sendToReview);
    await confirm(db, ["dues", { unionRate: 0, federationRate: 50 }], { seen: 1 });
    const { net } = await read(id);
    expect(await read(id)).toMatchObject({ isOutdated: true });
    expect(await refusal(step(id, approveReceipt))).toBe("409 payslip_outdated");
    await step(id, recalculate);
    const again = await read(id);
    expect(again).toMatchObject({ isOutdated: false, corrections: { basic: { cents: 100_000_000 } } });
    expect(again.net).toBeGreaterThan(Number(net));
    await step(id, approveReceipt);
  });
});
