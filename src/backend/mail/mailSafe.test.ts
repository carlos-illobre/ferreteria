// CU-28 (RF-CR-04, RF-CR-12, RF-CR-14, RF-US-29, ADR-0062 §4 and §6): outside production Google is never asked to send; who may touch the mailbox; and what never shows. Google is invented.
import { afterEach, describe, expect, it, vi } from "vitest";
import { entriesOf } from "@backend/app/auditLogFixtures";
import { holdOnly } from "@backend/app/permissionFixtures";
import { connectedMail, madeUpClient, madeUpRefresh, mailbox, mailTest, secretOf } from "./mailFixtures";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("outside production", () => {
  it("RF-CR-12: in the test installation it connects, sends nothing and shows how it would have gone", async () => {
    const test = await connectedMail({}, "pruebas");
    const answer = await (await test.post("test")).json();
    expect(answer).toMatchObject({
      lastTest: {
        state: "notSent",
        text: "De prueba: no se mandó",
        preview: { to: mailbox, subject: "Prueba del correo de Ferrebress", attachmentName: null },
      },
    });
    expect([test.google.asked, test.google.messages]).toEqual([[], []]);
  });

  it.each(["preproduccion", "", "Produccion"])(
    "RF-CR-12: with the environment %j nothing connects nor sends; a permission left there is forgotten, not given back",
    async (environment) => {
      const test = await connectedMail();
      vi.stubEnv("BACKUP_ENVIRONMENT", environment);
      expect(await test.shown()).toMatchObject({ connection: "closed", mailbox: null });
      for (const [action, body] of [["client", madeUpClient], ["connect"], ["test"]] as const)
        expect(await (await test.post(action, body)).json()).toMatchObject({ code: "mail_closed" });
      expect((await test.post("disconnect")).status).toBe(200);
      expect(await secretOf(test, "mail-token")).toBeUndefined();
      expect([test.google.asked, test.google.revoked]).toEqual([[], []]);
    },
  );
});

describe("the permission Google gives", () => {
  it("ADR-0062 §2: only production gives it back: Google would end it for every installation of the same project", async () => {
    const test = await connectedMail({}, "pruebas");
    test.google.consent = { scope: "openid", email: "otro@ejemplo.com" };
    expect(await test.connect()).toBe("/secrets?mail=noSending");
    test.google.consent = { email: "otro@ejemplo.com", refreshToken: "otro-refresco" };
    expect(await test.connect()).toBe("/secrets?mail=connected");
    expect((await test.post("disconnect")).status).toBe(200);
    expect(await secretOf(test, "mail-token")).toBeUndefined();
    expect(test.google.revoked).toEqual([]);
  });
});

describe("who may, and what never shows", () => {
  it("RF-CR-04 RF-US-29: without secrets.manage nothing; without confirming who acts, nothing changes", async () => {
    const test = await mailTest();
    expect(await (await test.post("connect")).json()).toMatchObject({ code: "mail_no_client" });
    await test.app.db.updateTable("session").set({ confirmed_until: null }).execute();
    const actions = ["client", "connect", "disconnect", "test"];
    for (const action of actions)
      expect(await (await test.post(action)).json()).toMatchObject({ code: "confirm_needed" });
    await holdOnly(test.app, ["params.edit"]);
    for (const action of actions)
      expect(await (await test.post(action)).json()).toMatchObject({ code: "no_permission" });
    expect((await test.app.request("/api/mail/mail")).status).toBe(403);
    expect((await test.app.request("/api/mail/callback?state=x")).status).toBe(403);
  });

  it("RF-CR-14, ADR-0062 §6: no key reaches a log, an answer nor the database; the mailbox, only the screen's answer", async () => {
    const levels = ["log", "info", "warn", "error", "debug"] as const;
    const logged = levels.map((level) => vi.spyOn(console, level));
    const test = await connectedMail({ answers: { send: () => Promise.reject(new Error(madeUpRefresh)) } });
    const answer = await (await test.post("test")).text();
    const logs = JSON.stringify(logged.flatMap((spy) => spy.mock.calls));
    const activity = JSON.stringify(await entriesOf(test.app.db));
    const settings = JSON.stringify(await test.app.db.selectFrom("public_setting").selectAll().execute());
    for (const secret of [madeUpRefresh, madeUpClient.secret, "acceso-de-prueba", "acceso-del-canje"])
      expect(answer + logs + activity + settings).not.toContain(secret);
    expect(logs + activity).not.toContain(mailbox);
  });
});
