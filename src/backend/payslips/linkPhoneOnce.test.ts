// RF-RS-67 ADR-0063 §1: only the phone in front of the counter is linked: an earlier QR, or what a phone got from it, ends with the next one, with a phone linked or taken off, and with who
// showed it losing the permission or their session.
import { afterEach, describe, expect, it, vi } from "vitest";
import { entriesOf } from "@backend/app/auditLogFixtures";
import { softAuthenticator } from "@modules/signin/server/softAuthenticator";
import type { EmployeeData, PhoneAsk } from "@shared/payslips/types";
import { anEmployee, type Payroll, payrollApp, postTo, readFrom } from "./payslipsFixtures";
import { askPage, linkedPhone, newCode, outcome, readCode, registerWith } from "./receiptPageFixtures";

vi.setConfig({ testTimeout: 30_000 });

afterEach(() => vi.restoreAllMocks());

const save = (payroll: Payroll, ask: PhoneAsk): Promise<Response> =>
  askPage(payroll, "phone/save", {
    body: { ticket: ask.ticket, passkey: registerWith(ask, softAuthenticator()) },
  });
const phonesOf = async (payroll: Payroll): Promise<EmployeeData["phones"]> =>
  ((await readFrom(payroll, `employee/${payroll.employeeId}`)) as EmployeeData).phones;

describe("one QR at a time", () => {
  it("RF-RS-67: «Mostrar otro código» ends the QR before, read or not", async () => {
    const payroll = await payrollApp();
    const stranger = await readCode(payroll, await newCode(payroll));
    const unread = await newCode(payroll);
    const theirs = await readCode(payroll, await newCode(payroll));
    expect(await outcome(await askPage(payroll, "phone/read", { body: { code: unread } }))).toBe(
      "410 phone_code_gone",
    );
    expect((await save(payroll, theirs)).status).toBe(200);
    expect(await outcome(await save(payroll, stranger))).toBe("410 phone_code_gone");
    expect(await phonesOf(payroll)).toHaveLength(1);
  });

  it("RF-RS-67: one employee's QR leaves another's alone", async () => {
    const payroll = await payrollApp();
    const mine = await readCode(payroll, await newCode(payroll));
    const data = { ...anEmployee, businessId: payroll.businessId, taxId: "20-00000002-8" };
    const added = await postTo(payroll, "employee", { id: null, seen: null, data });
    await newCode({ ...payroll, employeeId: ((await added.json()) as { id: string }).id });
    expect((await save(payroll, mine)).status).toBe(200);
  });

  it("RF-RS-67: with another CUIL since the phone read it, it links nobody", async () => {
    const payroll = await payrollApp();
    const waiting = await readCode(payroll, await newCode(payroll));
    const data = { ...anEmployee, businessId: payroll.businessId, taxId: "20-00000002-8" };
    await postTo(payroll, "employee", { id: payroll.employeeId, seen: 1, data });
    expect(await outcome(await save(payroll, waiting))).toBe("410 phone_code_gone");
    expect(await phonesOf(payroll)).toEqual([]);
  });

  it("RF-RS-48 RF-AU-08: Actividad says why whoever showed the QR could, and keeps neither the phone's address nor its key", async () => {
    const payroll = await payrollApp();
    await payroll.app.db.updateTable("session").set({ confirmed_with: "phone" }).execute();
    const key = softAuthenticator();
    const ask = await readCode(payroll, await newCode(payroll));
    const passkey = registerWith(ask, key) as { id: string };
    await askPage(payroll, "phone/save", { body: { ticket: ask.ticket, passkey }, ip: "203.0.113.99" });
    const entry = (await entriesOf(payroll.app.db)).at(-1);
    expect(entry).toMatchObject({
      ...{ type: "payslips.phoneLinked", outcome: "done", userId: payroll.app.userId },
      where: { ip: null },
      reasons: [{ permission: "payroll.issue", confirmation: { method: "phone" } }],
    });
    expect(entry?.reasons[0]?.grantedBy).toHaveLength(1);
    const [phone] = await phonesOf(payroll);
    await postTo(payroll, "phone/unlink", { employeeId: payroll.employeeId, phoneId: phone?.id });
    const kept = JSON.stringify(await entriesOf(payroll.app.db));
    expect(kept).toContain("payslips.phoneUnlinked");
    expect(kept).not.toMatch(new RegExp(`${passkey.id}|203\\.0\\.113\\.99`));
  });

  it("RF-RS-67: taking a phone off ends what was waiting to be linked", async () => {
    const payroll = await payrollApp();
    await linkedPhone(payroll);
    const waiting = await readCode(payroll, await newCode(payroll));
    const [phone] = await phonesOf(payroll);
    await postTo(payroll, "phone/unlink", { employeeId: payroll.employeeId, phoneId: phone?.id });
    expect(await outcome(await save(payroll, waiting))).toBe("410 phone_code_gone");
  });

  it.each(["permission", "session"])(
    "RF-RS-46 RF-RS-67: without the %s of who showed it, it links nobody",
    async (lost) => {
      const payroll = await payrollApp();
      const waiting = await readCode(payroll, await newCode(payroll));
      if (lost === "permission") await payroll.become([]);
      else await payroll.app.db.deleteFrom("session").execute();
      expect(await outcome(await save(payroll, waiting))).toBe("410 phone_code_gone");
      expect(await payroll.app.db.selectFrom("payslip_phone").selectAll().execute()).toEqual([]);
    },
  );
});
