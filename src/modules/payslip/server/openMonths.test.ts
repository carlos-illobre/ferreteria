// RF-RS-12 RF-RS-22 RF-RS-30 RF-RS-63: since which month what is filled in may change, for each one it reaches.
import { describe, expect, it, vi } from "vitest";
import { agreementId } from "../shared/agreementId";
import { voidReceipt } from "./issuedReceipt";
import { firstOpenOf, nextToMake, openFromOf } from "./openMonths";
import { confirm, employee, inWrite, refusal, requireMail } from "./payrollFixtures";
import { receiptBench } from "./receiptFixtures";
import { saveEmployee } from "./saveEmployee";

// Drawing a PDF takes seconds on a busy machine, with coverage.
vi.setConfig({ testTimeout: 30_000 });

const owners = ["ana", "bruno", "shop", agreementId];

describe("the months open", () => {
  it("RF-RS-63: the one after the last issued, of the employee, of their business and of everybody", async () => {
    const { db, issue, step } = await receiptBench();
    const newcomer = { ...employee, taxId: "20-00000002-8", startedOn: "2027-02-10", email: null };
    await inWrite(db, (write) =>
      saveEmployee(write, { id: "bruno", seen: null, data: newcomer }, { openFrom: null, requireMail }),
    );
    const open = (): Promise<(string | null)[]> => Promise.all(owners.map((id) => openFromOf(db, id)));
    const first = (): Promise<(string | null)[]> => Promise.all(owners.map((id) => firstOpenOf(db, id)));
    expect(await open()).toEqual([null, null, null, null]);
    // RF-RS-30: from the business's first month, or from when they started.
    expect(await first()).toEqual(["2026-12", "2027-02", "2026-12", "2026-12"]);
    const id = await issue();
    expect(await open()).toEqual(["2027-01", null, "2027-01", "2027-01"]);
    expect(await first()).toEqual(["2027-01", "2027-02", "2027-01", "2027-01"]);
    // A voided one keeps its own picture: what it read can be put right.
    await step(id, (write, asked) => voidReceipt(write, { ...asked, reason: "Mal la categoría" }));
    expect(await open()).toEqual([null, null, null, null]);
    await db.updateTable("payslip_business").set({ first_month: null }).execute();
    expect(await first()).toEqual([null, null, null, null]);
  });

  it("RF-RS-11 RF-RS-61: the next receipts to make are of the first month that somebody who works in it lacks", async () => {
    const { db, issue, run } = await receiptBench();
    expect(await nextToMake(db)).toBe("2026-12");
    await issue();
    expect(await nextToMake(db)).toBe("2027-01");
    await issue("2027-01");
    expect(await nextToMake(db)).toBe("2027-02");
    const left = { ...employee, leftOn: "2027-01-31" };
    await run((write) =>
      saveEmployee(write, { id: "ana", seen: 1, data: left }, { openFrom: "2027-02", requireMail }),
    );
    expect(await nextToMake(db)).toBeNull();
  });

  it("RF-RS-22: the first bases of a month can be written with others already issued: nobody read any", async () => {
    const { db } = await receiptBench();
    const bases = { least: 10_000_000, greatest: 400_000_000 };
    const save = (from: string, seen: number): Promise<number> =>
      confirm(db, ["bases", bases], { from, seen, openFrom: "2027-02" });
    expect(await save("2027-01", 1)).toBe(2);
    expect(await refusal(save("2027-01", 2))).toBe("409 payslip_month_issued");
  });
});
