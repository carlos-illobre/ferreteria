// RF-RS-67 ADR-0063: the mail that tells an employee that a phone was linked, and that the phone stays linked whatever becomes of it.
import { afterEach, describe, expect, it, vi } from "vitest";
import { entriesOf } from "@backend/app/auditLogFixtures";
import { readMessage } from "@modules/mailer/server/mailerFixtures";
import { anEmployee, payrollApp, postTo } from "./payslipsFixtures";
import { issuedToMail } from "./receiptMailFixtures";
import { linkedPhone } from "./receiptPageFixtures";

vi.setConfig({ testTimeout: 30_000 });

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("the mail that says a phone was linked", () => {
  it("RF-RS-67: goes to the employee's address and says when, and what to do if it was not them", async () => {
    const mailing = await issuedToMail();
    await linkedPhone(mailing);
    const { headers, parts } = readMessage(String(mailing.gmail.messages[0]));
    expect(headers).toMatchObject({
      To: anEmployee.email,
      Subject: "Se vinculó un celular para ver tus recibos de sueldo · El Tornillo Contento",
    });
    expect(String(parts[0]?.body)).toBe(
      [
        "Hola, Ana Ejemplo:",
        "El 16/12/2026 a las 12:00 se vinculó un celular para abrir los recibos de sueldo que te manda El Tornillo Contento.",
        "Si fuiste vos, no hace falta que hagas nada.",
        "Si no fuiste vos, avisá en el local para que lo desvinculen.",
      ].join("\r\n\r\n"),
    );
  });

  it("RF-RS-67: the phone stays linked if it does not go out, or there is nowhere to send it, and Actividad does not say it failed", async () => {
    const mailing = await issuedToMail({ send: () => Response.json({}, { status: 400 }) });
    await linkedPhone(mailing);
    expect((await entriesOf(mailing.app.db)).at(-1)).toMatchObject({ outcome: "done" });
    vi.unstubAllEnvs();
    const plain = await payrollApp();
    await postTo(plain, "email", { id: plain.employeeId, seen: 1, email: null });
    await linkedPhone(plain);
    expect(await plain.app.db.selectFrom("mail").selectAll().execute()).toEqual([]);
  });

  it("RF-RS-67: without a mailbox connected the phone is linked all the same; a failure of ours is told", async () => {
    const mailing = await issuedToMail();
    await mailing.app.db.deleteFrom("public_setting").execute();
    await linkedPhone(mailing);
    expect(await mailing.app.db.selectFrom("payslip_phone").selectAll().execute()).toHaveLength(2);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const failing = await issuedToMail();
    await failing.app.db.schema.dropTable("mail").execute();
    await linkedPhone(failing);
    expect(await failing.app.db.selectFrom("anomaly").select("type").execute()).toEqual([
      { type: "serverError" },
    ]);
  });
});
