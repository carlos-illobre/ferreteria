// RF-RS-67 ADR-0063: a linking that two take at once, left half done or shown by whom may no longer, links nobody; without a session there is none.
import { afterEach, describe, expect, it, vi } from "vitest";
import { signin } from "@backend/app/signin";
import { softAuthenticator } from "@modules/signin/server/softAuthenticator";
import type { EmployeeData } from "@shared/payslips/types";
import { type Payroll, payrollApp, readFrom } from "./payslipsFixtures";
import { askPage, newCode, readCode, registerWith } from "./receiptPageFixtures";

vi.setConfig({ testTimeout: 30_000 });

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const saveWith = (payroll: Payroll, ticket: string, passkey: object): Promise<Response> =>
  askPage(payroll, "phone/save", { body: { ticket, passkey } });

describe("linking", () => {
  it("two that read the same QR at once: one gets it; two that save with the same answer: one phone", async () => {
    const payroll = await payrollApp();
    const code = await newCode(payroll);
    const reads = await Promise.all([1, 2, 3].map(() => askPage(payroll, "phone/read", { body: { code } })));
    expect(reads.map(({ status }) => status).sort()).toEqual([200, 410, 410]);
    const ask = await readCode(payroll, await newCode(payroll));
    const saves = await Promise.all(
      [1, 2].map(() => saveWith(payroll, ask.ticket, registerWith(ask, softAuthenticator()))),
    );
    expect(saves.map(({ status }) => status).sort()).toEqual([200, 410]);
    expect(await payroll.app.db.selectFrom("payslip_phone").selectAll().execute()).toHaveLength(1);
  });

  it("the fingerprint more than 5 minutes later links nobody", async () => {
    const payroll = await payrollApp();
    const ask = await readCode(payroll, await newCode(payroll));
    payroll.app.setNow("2026-12-16T15:05:01.000Z");
    expect((await saveWith(payroll, ask.ticket, registerWith(ask, softAuthenticator()))).status).toBe(410);
  });

  it("a QR shown by an account taken away, or locked since, links nobody", async () => {
    for (const lose of ["removed", "locked"]) {
      const payroll = await payrollApp();
      const ask = await readCode(payroll, await newCode(payroll));
      const { db, userId } = payroll.app;
      if (lose === "removed") await db.transaction().execute((trx) => signin.endUserSessions(trx, userId));
      else await db.updateTable("session").set({ unlocked_until: "2026-12-16T14:59:59.000Z" }).execute();
      expect((await saveWith(payroll, ask.ticket, registerWith(ask, softAuthenticator()))).status).toBe(410);
    }
  });
});

it("without a session, the phones of an employee are neither listed, linked nor taken off", async () => {
  const payroll = await payrollApp();
  const out = { headers: { "Content-Type": "application/json", Cookie: "" } };
  const { employeeId, app } = payroll;
  const body = JSON.stringify({ employeeId, phoneId: "x" });
  expect((await app.request(`/api/payslips/employee/${employeeId}`, out)).status).toBe(401);
  for (const path of ["phone/new", "phone/unlink"])
    expect((await app.request(`/api/payslips/${path}`, { ...out, method: "POST", body })).status).toBe(401);
  expect(((await readFrom(payroll, `employee/${employeeId}`)) as EmployeeData).phones).toEqual([]);
});
