// Linking an employee's phone, against the real server (CU-26, RF-RS-46, RF-RS-67, ADR-0063): in person, once, seeing whose it will be, and without any way into the app.
import { afterEach, describe, expect, it, vi } from "vitest";
import type { PermissionId } from "@modules/access/shared/types";
import { entriesOf, phraseOf } from "@backend/app/auditLogFixtures";
import { events } from "@backend/app/events";
import { softAuthenticator } from "@modules/signin/server/softAuthenticator";
import type { EmployeeData } from "@shared/payslips/types";
import { anEmployee, everyPayroll, payrollApp, postTo, readFrom } from "./payslipsFixtures";
import { askPage, linkedPhone, newCode, outcome, readCode, registerWith } from "./receiptPageFixtures";

vi.setConfig({ testTimeout: 30_000 });

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("linking a phone", () => {
  it("RF-RS-67: the phone learns whose it will be before accepting; the counter hears both steps; it opens no session", async () => {
    const send = vi.spyOn(events, "send");
    const payroll = await payrollApp();
    const ask = await readCode(payroll, await newCode(payroll));
    expect(ask).toMatchObject({ employee: "Ana Ejemplo", business: "El Tornillo Contento" });
    expect(ask.options).toMatchObject({
      // One person may work for two businesses: their phone tells its keys apart.
      user: { name: "Recibos de sueldo · Ana Ejemplo · El Tornillo Contento" },
      authenticatorSelection: { residentKey: "required", userVerification: "required" },
    });
    const body = { ticket: ask.ticket, passkey: registerWith(ask, softAuthenticator()) };
    const saved = await askPage(payroll, "phone/save", { body });
    expect(await saved.json()).toEqual({ isLinked: true });
    expect(saved.headers.getSetCookie()).toEqual([]);
    const { employeeId, app } = payroll;
    expect(send.mock.calls).toEqual(
      ["read", "linked"].map((step) => [app.userId, "employeePhone", { employeeId, step }]),
    );
    const { phones } = (await readFrom(payroll, `employee/${employeeId}`)) as EmployeeData;
    expect(phones).toMatchObject([{ linkedAt: "2026-12-16T15:00:00.000Z" }]);
    expect(await app.db.selectFrom("passkey").selectAll().execute()).toEqual([]);
    const entry = (await entriesOf(app.db)).at(-1);
    expect(entry && phraseOf(entry)).toBe("Vinculó el celular de un empleado");
    expect(JSON.stringify(entry)).not.toMatch(/Ana|Tornillo|@/);
  });

  it("RF-RS-67: a business without a trade name goes by its legal one", async () => {
    const payroll = await payrollApp();
    await payroll.app.db.updateTable("payslip_business").set({ trade_name: null }).execute();
    const { business } = await readCode(payroll, await newCode(payroll));
    expect(business).toBe("Comercio de Prueba S.R.L.");
  });

  it("RF-RS-67: the QR serves once and for a while, and so does what the phone got", async () => {
    const payroll = await payrollApp();
    const code = await newCode(payroll);
    const ask = await readCode(payroll, code);
    const again = (): Promise<Response> => askPage(payroll, "phone/read", { body: { code } });
    expect(await outcome(await again())).toBe("410 phone_code_gone");
    const save = (passkey: object, ticket = ask.ticket): Promise<Response> =>
      askPage(payroll, "phone/save", { body: { ticket, passkey } });
    // Another challenge than the one it was given.
    const wrong = softAuthenticator().register("b3Rybw");
    expect(await outcome(await save(wrong))).toBe("400 phone_not_linked");
    const good = registerWith(ask, softAuthenticator());
    expect(await outcome(await save(good))).toBe("410 phone_code_gone");
    expect(await outcome(await save(good, "otro"))).toBe("410 phone_code_gone");
    const late = await newCode(payroll);
    payroll.app.setNow("2026-12-16T15:02:01.000Z");
    expect(await outcome(await askPage(payroll, "phone/read", { body: { code: late } }))).toBe(
      "410 phone_code_gone",
    );
  });

  it("RF-RS-67: closed at the counter, its QR links nobody, read or not; the next one does", async () => {
    const payroll = await payrollApp();
    const { employeeId } = payroll;
    const close = (): Promise<Response> => postTo(payroll, "phone/close", { employeeId });
    const code = await newCode(payroll);
    expect(await (await close()).json()).toEqual({ id: employeeId });
    expect(await outcome(await askPage(payroll, "phone/read", { body: { code } }))).toBe(
      "410 phone_code_gone",
    );
    const ask = await readCode(payroll, await newCode(payroll));
    await close();
    const body = { ticket: ask.ticket, passkey: registerWith(ask, softAuthenticator()) };
    expect(await outcome(await askPage(payroll, "phone/save", { body }))).toBe("410 phone_code_gone");
    await linkedPhone(payroll);
  });

  it.each(["unread", "read"])(
    "RF-RS-67: with the confirmation lapsed, closing ends an %s QR too",
    async (state) => {
      const payroll = await payrollApp();
      const { employeeId } = payroll;
      const code = await newCode(payroll);
      const ask = state === "read" ? await readCode(payroll, code) : null;
      await payroll.become(everyPayroll, { isConfirmed: false });
      expect((await postTo(payroll, "phone/close", { employeeId })).status).toBe(200);
      const after = ask
        ? await askPage(payroll, "phone/save", {
            body: { ticket: ask.ticket, passkey: registerWith(ask, softAuthenticator()) },
          })
        : await askPage(payroll, "phone/read", { body: { code } });
      expect(await outcome(after)).toBe("410 phone_code_gone");
    },
  );

  it("RF-RS-67: with another CUIL since the QR was shown, it links nobody; two phones at most", async () => {
    const payroll = await payrollApp();
    const { employeeId, businessId } = payroll;
    const code = await newCode(payroll);
    const data = { ...anEmployee, businessId, taxId: "20-00000002-8" };
    await postTo(payroll, "employee", { id: employeeId, seen: 1, data });
    expect(await outcome(await askPage(payroll, "phone/read", { body: { code } }))).toBe(
      "410 phone_code_gone",
    );
    await linkedPhone(payroll);
    const ask = await readCode(payroll, await newCode(payroll));
    // The one they have already says no to being linked again.
    expect((ask.options as { excludeCredentials: object[] }).excludeCredentials).toHaveLength(1);
    await linkedPhone(payroll);
    const third = await postTo(payroll, "phone/new", { employeeId });
    expect(await outcome(third)).toBe("409 payslip_too_many_phones");
    expect(await outcome(await postTo(payroll, "phone/new", { employeeId: "nadie" }))).toBe(
      "404 payslip_not_found",
    );
  });

  it("RF-RS-46 RF-RS-67: it asks for «Emitir» and to confirm; so does taking one off, which is in Actividad", async () => {
    const payroll = await payrollApp();
    await linkedPhone(payroll);
    const { employeeId, app } = payroll;
    const { phones } = (await readFrom(payroll, `employee/${employeeId}`)) as EmployeeData;
    const phoneId = String(phones[0]?.id);
    const all = async (): Promise<string[]> => [
      await outcome(await postTo(payroll, "phone/new", { employeeId })),
      await outcome(await postTo(payroll, "phone/unlink", { employeeId, phoneId })),
      await outcome(await postTo(payroll, "phone/close", { employeeId })),
    ];
    const manage: PermissionId[] = ["payroll.review", "payroll.manage"];
    await payroll.become(manage);
    expect(await all()).toEqual(Array(3).fill("403 no_permission"));
    await payroll.become(everyPayroll, { isConfirmed: false });
    expect(await all()).toEqual(["403 confirm_needed", "403 confirm_needed", "200 undefined"]);
    await payroll.become(everyPayroll);
    expect(await (await postTo(payroll, "phone/unlink", { employeeId, phoneId })).json()).toEqual({
      id: phoneId,
    });
    expect(await readFrom(payroll, `employee/${employeeId}`)).toMatchObject({ phones: [] });
    const entry = (await entriesOf(app.db)).at(-1);
    expect(entry && phraseOf(entry)).toBe("Desvinculó el celular de un empleado");
  });
});
