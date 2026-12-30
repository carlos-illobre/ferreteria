// RF-RS-67 to RF-RS-70 ADR-0063: the links of an employee's receipts: which one opens what, until when, and what ends them.
import { describe, expect, it, vi } from "vitest";
import { changeEmail } from "./changeEmail";
import { dropLink } from "./dropLink";
import { voidReceipt } from "./issuedReceipt";
import { makeLink } from "./makeLink";
import { openLink } from "./openLink";
import { employee, inWrite, refusal, requireMail } from "./payrollFixtures";
import { readLinks } from "./readLinks";
import { type Bench, january, receiptBench } from "./receiptFixtures";
import { receiptToSend } from "./receiptToSend";
import { saveEmployee } from "./saveEmployee";

vi.setConfig({ testTimeout: 30_000 });

const link = (
  bench: Bench,
  id: string,
  { of, now = january.now }: { of: string; now?: string },
): Promise<void> =>
  inWrite(
    bench.db,
    (write) =>
      makeLink(write, {
        ...{ id, receipt_id: of, token_hash: `hash-${id}`, expires_at: "2027-02-04T02:59:59.999Z" },
      }),
    { now },
  );
const opens = async (bench: Bench, id: string, more: object = {}): Promise<boolean> =>
  (await openLink(bench.db, {
    ...{ tokenHash: `hash-${id}`, employeeId: "ana", now: "2027-01-05T12:00:00.000Z", ...more },
  })) !== null;
const seenNow = async (bench: Bench): Promise<number> =>
  (await bench.db.selectFrom("payslip_employee").select("version").executeTakeFirstOrThrow()).version;
const save = async (bench: Bench, changes: object): Promise<number> => {
  const seen = await seenNow(bench);
  return bench.run((write) =>
    saveEmployee(
      write,
      { id: "ana", seen, data: { ...employee, ...changes } },
      { openFrom: null, requireMail },
    ),
  );
};

describe("a link", () => {
  it("RF-RS-68 RF-RS-70: opens the PDF as it was issued, and only the first time is written", async () => {
    const bench = await receiptBench();
    const id = await bench.issue();
    await link(bench, "a", { of: id });
    const asked = { tokenHash: "hash-a", employeeId: "ana" };
    const opened = await openLink(bench.db, { ...asked, now: "2027-01-05T12:00:00.000Z" });
    const { pdf } = await bench.db.selectFrom("payslip_receipt").select("pdf").executeTakeFirstOrThrow();
    expect(opened?.pdf.toString("base64")).toBe(pdf);
    await openLink(bench.db, { ...asked, now: "2027-01-06T12:00:00.000Z" });
    expect(await readLinks(bench.db, id, january)).toEqual([
      {
        ...{ mailId: null, state: "live", expiresAt: "2027-02-04T02:59:59.999Z" },
        openedAt: "2027-01-05T12:00:00.000Z",
      },
    ]);
  });

  it("RF-RS-69 RF-RS-70: nothing for somebody else's phone, an unknown one or one that expired", async () => {
    const bench = await receiptBench();
    const id = await bench.issue();
    await link(bench, "a", { of: id });
    expect(await opens(bench, "a", { employeeId: "otro" })).toBe(false);
    expect(await opens(bench, "b")).toBe(false);
    const late = "2027-02-04T03:00:00.000Z";
    expect(await opens(bench, "a", { now: late })).toBe(false);
    expect(await readLinks(bench.db, id, { now: late })).toMatchObject([
      { state: "expired", openedAt: null },
    ]);
  });

  it("RF-RS-69: another one ends it; if that one did not go out, it opens again", async () => {
    const bench = await receiptBench();
    const id = await bench.issue();
    await link(bench, "a", { of: id });
    await link(bench, "b", { of: id, now: "2027-01-04T13:00:00.000Z" });
    expect([await opens(bench, "a"), await opens(bench, "b")]).toEqual([false, true]);
    expect((await readLinks(bench.db, id, january)).map(({ state }) => state)).toEqual(["ended", "live"]);
    await bench.run((write) => dropLink(write, "b"));
    expect(await opens(bench, "a")).toBe(true);
  });

  it("RF-RS-69: a voided receipt, another address or another CUIL end it; the person leaving does not", async () => {
    const bench = await receiptBench();
    const id = await bench.issue();
    await link(bench, "a", { of: id });
    await save(bench, { leftOn: "2027-01-31" });
    expect(await opens(bench, "a")).toBe(true);
    const seen = await seenNow(bench);
    await bench.run((write) => changeEmail(write, { id: "ana", seen, email: "otro@ejemplo.com" }));
    expect(await opens(bench, "a")).toBe(false);
    expect(await readLinks(bench.db, id, january)).toMatchObject([{ state: "ended" }]);
    await link(bench, "b", { of: id, now: "2027-01-04T13:00:00.000Z" });
    const mail = { email: "otro@ejemplo.com", leftOn: "2027-01-31" };
    await save(bench, { ...mail, taxId: "20-00000002-8" });
    expect(await opens(bench, "b")).toBe(false);
    await link(bench, "c", { of: id, now: "2027-01-04T14:00:00.000Z" });
    expect(await opens(bench, "c")).toBe(true);
    await bench.step(id, (write, asked) => voidReceipt(write, { ...asked, reason: "Prueba" }));
    expect(await opens(bench, "c")).toBe(false);
  });

  it("RF-RS-36: only an issued receipt is sent, and nothing of it changes", async () => {
    const bench = await receiptBench();
    const id = await bench.issue();
    const { version: seen } = await bench.read(id);
    expect(await bench.run((write) => receiptToSend(write, { id, seen }))).toMatchObject({
      ...{ employeeId: "ana", month: "2026-12", number: 1 },
      sheet: { employee: { name: employee.name } },
    });
    expect((await bench.read(id)).version).toBe(seen);
    const [draft] = await bench.make("2027-01");
    const early = bench.run((write) => receiptToSend(write, { id: String(draft), seen: 1 }));
    expect(await refusal(early)).toBe("409 payslip_wrong_step");
  });
});
