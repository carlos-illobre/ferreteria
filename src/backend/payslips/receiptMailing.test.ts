// Sending an issued receipt (CU-26, RF-RS-31, RF-RS-36 to RF-RS-43, RF-RS-45, RF-RS-46, RF-RS-48; ADR-0061 §5, ADR-0062), against the real server and an invented Google: to whom, closed with what, how it
// ended, and what is not sent.
import { afterEach, describe, expect, it, vi } from "vitest";
import type { PermissionId } from "@modules/access/shared/types";
import { entriesOf, phraseOf } from "@backend/app/auditLogFixtures";
import { mailAccount } from "@backend/app/mailAccount";
import { madeUpAccount, noAnswer, readMessage } from "@modules/mailer/server/mailerFixtures";
import * as render from "@modules/payslip/server/renderPayslip";
import type { ReceiptMail, ReceiptsData } from "@shared/payslips/types";
import { everyPayroll, postTo, readFrom } from "./payslipsFixtures";
import { issuedToMail, mailTo } from "./receiptMailFixtures";

vi.setConfig({ testTimeout: 30_000 });
vi.mock("@modules/payslip/server/renderPayslip", { spy: true });

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

const to = mailTo;
const codeOf = async (answer: Response): Promise<unknown> =>
  ((await answer.json()) as { code?: string }).code;

describe("sending a receipt", () => {
  it("RF-RS-36 RF-RS-38 RF-RS-39: to the employee, with the month and the business, no amount, and a PDF only their DNI opens", async () => {
    const mailing = await issuedToMail();
    expect((await mailing.read()).mail).toEqual({
      ...{ to, isReady: true, sent: [], attachmentName: "Recibo de sueldo 12-2026.pdf" },
      subject: "Tu recibo de sueldo de diciembre de 2026 · El Tornillo Contento",
      text: "Te mandamos tu recibo de sueldo de diciembre. Se abre con tu número de DNI. Por favor, imprimilo, firmalo y devolvelo en el local.",
    });
    expect(await (await mailing.send()).json()).toEqual({ id: mailing.id, state: "sent" });
    const { headers, parts } = readMessage(String(mailing.gmail.messages[0]));
    const { subject, text } = (await mailing.read()).mail as ReceiptMail;
    expect(headers).toMatchObject({ From: madeUpAccount.address, To: to, Subject: subject });
    const [read, attached] = parts.map(({ body }) => body.toString("latin1"));
    expect(read).toBe(Buffer.from(text).toString("latin1"));
    expect(subject + text).not.toMatch(/\$|1\.3\d\d/);
    expect(attached).toMatch(/^%PDF[^]*\/Encrypt/);
    // 27-00000001-4: the DNI is 1.
    expect(vi.mocked(render.renderPayslip).mock.lastCall?.[1]).toMatchObject({ password: "1", stamp: null });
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

  it("RF-RS-43: one that went out is not hidden by a later one that did not", async () => {
    let isFirst = true;
    const send = (): Response => {
      const status = isFirst ? 200 : 400;
      isFirst = false;
      return Response.json({}, { status });
    };
    const mailing = await issuedToMail({ send });
    await mailing.send();
    mailing.app.setNow("2026-12-16T15:01:00.000Z");
    expect(await (await mailing.send()).json()).toMatchObject({ state: "failed" });
    expect((await mailing.read()).mail?.sent.map(({ state }) => state)).toEqual(["failed", "sent"]);
    const { receipts } = (await readFrom(mailing, "receipts")) as ReceiptsData;
    expect(receipts[0]?.mail?.state).toBe("sent");
  });

  it("S15 RF-RS-43 RF-CR-08: one that may have gone out is not hidden by a later one that did not", async () => {
    let isFirst = true;
    const send = (): Response | Promise<Response> => {
      if (!isFirst) return Response.json({}, { status: 400 });
      isFirst = false;
      return noAnswer();
    };
    const mailing = await issuedToMail({ send });
    expect(await (await mailing.send()).json()).toMatchObject({ state: "unknown" });
    mailing.app.setNow("2026-12-16T15:01:00.000Z");
    expect(await (await mailing.send()).json()).toMatchObject({ state: "failed" });
    const inList = async (): Promise<unknown> =>
      ((await readFrom(mailing, "receipts")) as ReceiptsData).receipts[0]?.mail;
    expect(await inList()).toEqual({ state: "unknown", askedAt: "2026-12-16T15:00:00.000Z" });
    // Still on its way.
    const first = mailing.app.db.updateTable("mail").where("state", "=", "unknown");
    await first.set({ state: "sending", asked_at: "2026-12-16T15:00:59.000Z" }).execute();
    expect(await inList()).toEqual({ state: "sending", askedAt: "2026-12-16T15:00:59.000Z" });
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
    expect(text).toMatch(/^Este es un recibo de prueba: no tiene validez\.\n\nTe mandamos tu recibo/);
    expect(await (await mailing.send()).json()).toMatchObject({ state: "sent" });
    const { headers, parts } = readMessage(String(mailing.gmail.messages[0]));
    expect(headers).toMatchObject({ To: mailTo, Subject: subject });
    expect(parts[0]?.body.toString()).toBe(text.replace(/\n/g, "\r\n"));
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
