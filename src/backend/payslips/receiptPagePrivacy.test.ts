// RF-RS-69 RF-RS-70 ADR-0063: what the open page lets through: neither a phone taken off, nor too many requests, nor a token kept anywhere.
import { afterEach, describe, expect, it, vi } from "vitest";
import type { EmployeeData, ReceiptMail } from "@shared/payslips/types";
import { securityLimits } from "@shared/security/securityLimits";
import { payrollApp, postTo, readFrom } from "./payslipsFixtures";
import { issuedToMail, type Mailing } from "./receiptMailFixtures";
import { askPage, lastToken, newNetwork, openWith, outcome } from "./receiptPageFixtures";

vi.setConfig({ testTimeout: 30_000 });

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const sent = async (): Promise<{ mailing: Mailing; token: string }> => {
  const mailing = await issuedToMail();
  await mailing.send();
  return { mailing, token: lastToken(mailing) };
};

describe("what the page gives away", () => {
  it("RF-RS-69: a phone taken off opens nothing more", async () => {
    const { mailing, token } = await sent();
    const { employeeId } = mailing;
    const { phones } = (await readFrom(mailing, `employee/${employeeId}`)) as EmployeeData;
    await postTo(mailing, "phone/unlink", { employeeId, phoneId: phones[0]?.id });
    expect(await outcome(await openWith(mailing, mailing.phone, token))).toBe("403 receipt_closed");
  });

  it("RF-RS-70: so many requests of one network, whatever they end in; another network goes on", async () => {
    const payroll = await payrollApp();
    const ip = newNetwork();
    const ask = async (): Promise<number> => (await askPage(payroll, "challenge", { ip })).status;
    const statuses = [];
    for (let n = 0; n < securityLimits.receiptPagePerNetwork; n += 1) statuses.push(await ask());
    expect(new Set(statuses)).toEqual(new Set([200]));
    const refused = await askPage(payroll, "open", { ip });
    expect(refused.headers.get("Referrer-Policy")).toBe("no-referrer");
    expect(await outcome(refused)).toBe("429 too_many_attempts");
    expect((await askPage(payroll, "challenge")).status).toBe(200);
  });

  it("RF-RS-68 RF-RS-70: the address is the installation's own, always by HTTPS", async () => {
    const mailing = await issuedToMail();
    const address = `http://recibos.ejemplo.com/api/payslips/receipt/${mailing.id}`;
    const { mail } = (await (await mailing.app.request(address)).json()) as { mail: ReceiptMail };
    expect(mail.text).toContain("\nhttps://recibos.ejemplo.com/recibo#…\n");
  });

  it("RF-RS-70: the token is kept nowhere: neither in the database, nor in Actividad, nor in what the screens or the log say", async () => {
    const said = ["log", "warn", "error"].map((name) =>
      vi.spyOn(console, name as "log").mockImplementation(() => undefined),
    );
    const { mailing, token } = await sent();
    expect(token).toMatch(/^[0-9a-f]{40}$/);
    await openWith(mailing, mailing.phone, token);
    const { db } = mailing.app;
    const tables = ["payslip_link", "mail", "audit_entry", "audit_change", "idempotency", "anomaly"] as const;
    const rows = [];
    for (const table of tables) rows.push(await db.selectFrom(table).selectAll().execute());
    const everything = JSON.stringify([rows, await mailing.read(), said.map(({ mock }) => mock.calls)]);
    expect(everything).not.toContain(token);
  });
});
