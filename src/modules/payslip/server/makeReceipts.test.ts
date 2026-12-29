// CU-26 RF-RS-11 RF-RS-13 RF-RS-30 RF-RS-51 ADR-0061 §4: a month starts worked out, for whoever works in it, and only once.
import { describe, expect, it, vi } from "vitest";
import { deleteEmployee } from "./deleteEmployee";
import { makeReceipts } from "./makeReceipts";
import { deleteDraft, sendToReview } from "./moveReceipt";
import { business, employee, inWrite, refusal, requireMail } from "./payrollFixtures";
import { readReceipts } from "./readReceipts";
import { type Bench, receiptBench } from "./receiptFixtures";
import { saveBusiness } from "./saveBusiness";
import { saveEmployee } from "./saveEmployee";

// Drawing a PDF takes seconds on a busy machine, with coverage.
vi.setConfig({ testTimeout: 30_000 });

const addTo = ({ db }: Bench, id: string, changes: object): Promise<number> =>
  inWrite(db, (write) =>
    saveEmployee(
      write,
      { id, seen: null, data: { ...employee, email: null, ...changes } },
      { openFrom: null, requireMail },
    ),
  );

describe("making a month's receipts", () => {
  it("CU-26 RF-RS-13: a draft for each one, worked out, without anything that happened", async () => {
    const bench = await receiptBench();
    const [id = ""] = await bench.make();
    expect(await bench.read(id)).toMatchObject({
      ...{ status: "draft", version: 1, month: "2026-12", employeeName: "Ejemplo, Ana", number: null },
      ...{ net: 131903164, isOutdated: false, pending: [], replaces: null, news: { absences: 0 } },
    });
    // Asked again, there is nobody left.
    expect(await bench.make()).toEqual([]);
  });

  it("RF-RS-11: whoever left before or starts later has none", async () => {
    const bench = await receiptBench();
    await addTo(bench, "left", { taxId: "20-00000002-8", leftOn: "2026-11-30" });
    await addTo(bench, "later", { taxId: "27-00000003-0", startedOn: "2027-01-02" });
    expect(await bench.make()).toHaveLength(1);
    const { employeeId } = await bench.read("r1");
    expect(employeeId).toBe("ana");
  });

  it("RF-RS-30: none before the business's first month, nor while nobody says it, nor of a month that has not started", async () => {
    const bench = await receiptBench();
    expect(await bench.make("2026-11")).toEqual([]);
    await bench.db.updateTable("payslip_business").set({ first_month: null }).execute();
    expect(await bench.make()).toEqual([]);
    const ahead = bench.run((write) =>
      makeReceipts(write, { month: "2027-02" }, { today: "2027-01-31", newId: () => "x" }),
    );
    expect(await refusal(ahead)).toBe("409 payslip_month_out");
    const wrong = bench.run((write) =>
      makeReceipts(write, { month: "2027-13" }, { today: "2027-01-31", newId: () => "x" }),
    );
    expect(await refusal(wrong)).toBe("400 payslip_invalid_value");
  });

  it("RF-RS-04 RF-RS-62: with something missing there is a draft without a net; with something proposed, one with it", async () => {
    const bench = await receiptBench({ isSettled: false });
    const [id = ""] = await bench.make();
    const draft = await bench.read(id);
    expect(draft).toMatchObject({ net: null, lines: null, totals: null });
    expect(draft.pending).toContain("workRisk");
  });

  it("ADR-0061 §4: only of the one asked", async () => {
    const bench = await receiptBench();
    await addTo(bench, "bruno", { taxId: "20-00000002-8", name: "Ejemplo, Bruno" });
    expect(await bench.make("2026-12", "bruno")).toEqual(["r1"]);
    expect(await bench.make("2026-12", "nobody")).toEqual([]);
    expect(await bench.make()).toEqual(["r2"]);
    expect((await readReceipts(bench.db)).map((one) => one.employeeId)).toEqual(["ana", "bruno"]);
  });
});

describe("taking away (RF-RS-51)", () => {
  it("RF-RS-51: a draft goes away; one that was sent, not until it is a draft again", async () => {
    const bench = await receiptBench();
    const [id = ""] = await bench.make();
    await bench.step(id, sendToReview);
    expect(await refusal(bench.step(id, deleteDraft))).toBe("409 payslip_wrong_step");
    const [other = ""] = await bench.make("2027-01");
    await bench.step(other, deleteDraft);
    expect(await refusal(bench.read(other))).toBe("404 payslip_not_found");
  });

  it("RF-RS-51: somebody without issued receipts goes with their drafts and data; with one, they stay", async () => {
    const bench = await receiptBench();
    await bench.make();
    const remove = (seen: number, id = "ana"): Promise<void> =>
      bench.run((write) => deleteEmployee(write, { id, seen }));
    expect(await refusal(remove(1, "nobody"))).toBe("404 payslip_not_found");
    expect(await refusal(remove(7))).toBe("409 payslip_changed");
    await remove(1);
    expect(await readReceipts(bench.db)).toEqual([]);
    const left = bench.db.selectFrom("payslip_setting").select("setting").where("owner_id", "=", "ana");
    expect(await left.execute()).toEqual([]);
    const other = await receiptBench();
    await other.issue();
    const kept = other.run((write) => deleteEmployee(write, { id: "ana", seen: 1 }));
    expect(await refusal(kept)).toBe("409 payslip_has_receipts");
  });

  it("RF-RS-30: with one issued, the business's first month stays", async () => {
    const bench = await receiptBench();
    const start = (firstMonth: string, seen: number): Promise<number> =>
      bench.run((write) => saveBusiness(write, { id: "shop", seen, data: { ...business, firstMonth } }));
    expect(await start("2026-11", 1)).toBe(2);
    expect(await start("2026-12", 2)).toBe(3);
    await bench.issue();
    expect(await refusal(start("2026-11", 3))).toBe("409 payslip_first_month_fixed");
    expect(await start("2026-12", 3)).toBe(4);
  });
});
