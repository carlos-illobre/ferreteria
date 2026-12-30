// Sending an issued receipt (CU-26, RF-RS-31, RF-RS-36 to RF-RS-43, RF-RS-45, RF-RS-46, RF-RS-48; ADR-0061 §5, ADR-0062), against the real server and an invented Google: to whom, closed with what, how it
// ended, and what is not sent.
import { afterEach, describe, expect, it, vi } from "vitest";
import type { PermissionId } from "@modules/access/shared/types";
import { entriesOf, phraseOf } from "@backend/app/auditLogFixtures";
import { mailAccount } from "@backend/app/mailAccount";
import { madeUpAccount, noAnswer, readMessage } from "@modules/mailer/server/mailerFixtures";
import type { ReceiptMail, ReceiptsData } from "@shared/payslips/types";
import { everyPayroll, postTo, readFrom } from "./payslipsFixtures";
import { issuedToMail, mailTo } from "./receiptMailFixtures";

vi.setConfig({ testTimeout: 30_000 });

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

const to = mailTo;
const codeOf = async (answer: Response): Promise<unknown> =>
  ((await answer.json()) as { code?: string }).code;

describe("sending a receipt", () => {
  it("RF-RS-36 RF-RS-38 RF-RS-39: to the employee, who sends it and why, the address on sight and no amount, attachment nor picture", async () => {
    const mailing = await issuedToMail();
    expect((await mailing.read()).mail).toEqual({
      ...{ to, isReady: true, hasPhone: true, sent: [] },
      subject: "Tu recibo de sueldo de diciembre de 2026 · El Tornillo Contento",
      text: [
        "Hola, Ana Ejemplo:",
        "El Tornillo Contento te manda tu recibo de sueldo de diciembre de 2026.",
        "Abrilo desde el celular que vinculaste en el local:\nhttp://localhost/recibo#…",
        "Te va a pedir la huella, la cara o la clave con la que desbloqueás el celular. El enlace sirve hasta el 15/01/2027.",
        "Por favor, imprimilo, firmalo y devolvelo en el local.",
        "No te pedimos contraseñas ni datos del banco. Si no esperabas este correo, no abras el enlace y avisale a El Tornillo Contento.",
      ].join("\n\n"),
    });
    expect(await (await mailing.send()).json()).toEqual({ id: mailing.id, state: "sent" });
    const { headers, parts } = readMessage(String(mailing.gmail.messages[0]));
    const { subject, text } = (await mailing.read()).mail as ReceiptMail;
    const From = `El Tornillo Contento <${madeUpAccount.address}>`;
    expect(headers).toMatchObject({ From, To: to, Subject: subject });
    const [read, html] = parts.map(({ body }) => body.toString().replace(/#[0-9a-f]{40}/g, "#…"));
    expect(parts).toHaveLength(2);
    expect(read).toBe(text.replace(/\n/g, "\r\n"));
    expect(html).toContain("<br>http://localhost/recibo#…</p>");
    expect(html).not.toMatch(/<(img|script|style|link)/);
    expect(subject + text).not.toMatch(/\$|1\.3\d\d/);
  });

  it("RF-RS-40 RF-RS-43 RF-RS-48: the receipt shows it, the list too, and Actividad says which, not to whom", async () => {
    const mailing = await issuedToMail();
    await mailing.send();
    expect((await mailing.read()).mail?.sent).toMatchObject([{ state: "sent", to }]);
    const { receipts } = (await readFrom(mailing, "receipts")) as ReceiptsData;
    expect(receipts[0]?.mail).toEqual({ state: "sent", askedAt: "2026-12-16T15:00:00.000Z" });
    const entry = (await entriesOf(mailing.app.db)).at(-1);
    expect(entry && phraseOf(entry)).toBe("Mandó por correo el recibo N.º 1 de diciembre de 2026");
    expect(JSON.stringify(entry)).not.toMatch(/@|Ejemplo, Ana|Tornillo/);
  });

  it("RF-RS-68 RF-RS-70: the address is the installation's own, always by HTTPS", async () => {
    const mailing = await issuedToMail();
    const address = `http://recibos.ejemplo.com/api/payslips/receipt/${mailing.id}`;
    const { mail } = (await (await mailing.app.request(address)).json()) as { mail: ReceiptMail };
    expect(mail.text).toContain("\nhttps://recibos.ejemplo.com/recibo#…\n");
  });

  it("RF-RS-38: a business without a trade name goes by its legal one, as the receipt was issued", async () => {
    const mailing = await issuedToMail();
    const { sheet } = await mailing.app.db
      .selectFrom("payslip_receipt")
      .select("sheet")
      .executeTakeFirstOrThrow();
    const nameless = String(sheet).replace('"tradeName":"El Tornillo Contento"', '"tradeName":null');
    await mailing.app.db.updateTable("payslip_receipt").set({ sheet: nameless }).execute();
    expect((await mailing.read()).mail?.subject).toMatch(/ · Comercio de Prueba S\.R\.L\.$/);
  });

  it("RF-CR-08: without Google's answer nobody knows, and the same request again sends no other", async () => {
    const mailing = await issuedToMail({ send: noAnswer });
    const headers = { "Idempotency-Key": "la-misma" };
    const again = (): Promise<Response> =>
      mailing.app.request("/api/payslips/receipt/mail", {
        ...{ method: "POST", body: JSON.stringify({ id: mailing.id, seen: 5, to }) },
        headers: { "Content-Type": "application/json", ...headers },
      });
    expect(await (await again()).json()).toMatchObject({ state: "unknown" });
    expect(await (await again()).json()).toMatchObject({ state: "unknown" });
    expect(mailing.gmail.messages).toHaveLength(1);
  });
});

describe("what is not sent", () => {
  it("RF-RS-38: the address changed since it was on the screen: nothing goes, to the old one nor to the new", async () => {
    const mailing = await issuedToMail();
    await postTo(mailing, "email", { id: mailing.employeeId, seen: 1, email: "empleado9@ejemplo.com" });
    expect(await codeOf(await mailing.send())).toBe("payslip_changed");
    await postTo(mailing, "email", { id: mailing.employeeId, seen: 2, email: null });
    expect(await codeOf(await mailing.send())).toBe("payslip_changed");
    expect((await mailing.read()).mail?.to).toBeNull();
    expect((await mailing.send({ to: null })).status).toBe(400);
    expect(mailing.gmail.asked).toEqual([]);
  });

  it("RF-RS-67: without a phone to open it with, nothing goes and the screen says so", async () => {
    const mailing = await issuedToMail();
    await mailing.app.db.deleteFrom("payslip_phone").execute();
    expect((await mailing.read()).mail?.hasPhone).toBe(false);
    expect(await codeOf(await mailing.send())).toBe("payslip_no_phone");
    expect(mailing.gmail.asked).toEqual([]);
  });

  it("RF-RS-45 RF-RS-46: it asks for «Emitir» and to confirm who acts", async () => {
    const mailing = await issuedToMail();
    const manage: PermissionId[] = ["payroll.review", "payroll.manage"];
    await mailing.become(manage);
    expect(await codeOf(await mailing.send())).toBe("no_permission");
    await mailing.become(everyPayroll, { isConfirmed: false });
    expect(await codeOf(await mailing.send())).toBe("confirm_needed");
    expect(mailing.gmail.asked).toEqual([]);
  });

  it("RF-RS-31: a voided one no longer goes, and still says to whom it went; one not issued has no mail", async () => {
    const mailing = await issuedToMail();
    await mailing.send();
    await postTo(mailing, "receipt/void", { id: mailing.id, seen: 5, reason: "Prueba" });
    expect(await codeOf(await mailing.send())).toBe("payslip_changed");
    expect(await codeOf(await mailing.send({ seen: 6 }))).toBe("payslip_wrong_step");
    expect((await mailing.read()).mail?.sent).toMatchObject([{ state: "sent", to }]);
    const { ids } = (await (await postTo(mailing, "receipts/make", { month: "2026-12" })).json()) as {
      ids: [string];
    };
    expect(await readFrom(mailing, `receipt/${ids[0]}`)).toMatchObject({ mail: null });
  });

  it("RF-CR-13 RF-RS-41: without a mailbox it says so, and everything else goes on", async () => {
    const mailing = await issuedToMail();
    await mailAccount.forget(mailing.app.filesDir, madeUpAccount.refreshToken);
    expect((await mailing.read()).mail?.isReady).toBe(false);
    expect(await codeOf(await mailing.send())).toBe("mail_not_connected");
    expect((await mailing.app.request(`/api/payslips/receipt/${mailing.id}/pdf`)).status).toBe(200);
  });

  it("RF-RS-42: the test installation sends it to the employee's address, saying it is a test receipt", async () => {
    const mailing = await issuedToMail({}, "pruebas");
    const { subject, text } = (await mailing.read()).mail as ReceiptMail;
    expect(subject).toMatch(/^\[Prueba\] Tu recibo de sueldo de diciembre de 2026 · /);
    expect(text).toMatch(/^Este es un recibo de prueba: no tiene validez\.\n\nHola, Ana Ejemplo:/);
    expect(await (await mailing.send()).json()).toMatchObject({ state: "sent" });
    const { headers, parts } = readMessage(String(mailing.gmail.messages[0]));
    expect(headers).toMatchObject({ To: mailTo, Subject: subject });
    expect(parts[0]?.body.toString().replace(/#[0-9a-f]{40}/, "#…")).toBe(text.replace(/\n/g, "\r\n"));
  });

  it.each(["preproduccion", "", "Pruebas"])(
    "RF-RS-42: with the environment %j Google is not asked, and it says so",
    async (environment) => {
      const mailing = await issuedToMail({}, environment);
      expect((await mailing.read()).mail?.isReady).toBe(true);
      expect(await (await mailing.send()).json()).toMatchObject({ state: "notSent" });
      expect(mailing.gmail.asked).toEqual([]);
    },
  );
});
