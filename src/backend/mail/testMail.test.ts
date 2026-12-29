// CU-28 «Probar» and what every use gets from sendAppMail (RF-CR-08, RF-CR-11 to RF-CR-14, ADR-0062 §2 to §4): how it ends, the cap of the day, the permission cut by Google, and what a stop leaves. Google is invented.
import { afterEach, describe, expect, it, vi } from "vitest";
import { entriesOf, phraseOf } from "@backend/app/auditLogFixtures";
import { secretsDirOf, readSecret, writeSecret } from "@backend/app/secretFiles";
import { shownAnomalies } from "@backend/app/shownAnomalies";
import { securityLimits } from "@shared/security/securityLimits";
import { connectedMail, mailbox, type MailTest } from "./mailFixtures";
import { onStart } from "./onStart";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

const cutAnswer = { token: () => Response.json({ error: "invalid_grant" }, { status: 400 }) };
const lastEntry = async ({ app }: MailTest) => (await entriesOf(app.db)).at(-1);

describe("in production", () => {
  it("RF-CR-04 RF-CR-08 RF-CR-14: the test goes from the mailbox to itself; Actividad does not say to whom", async () => {
    const test = await connectedMail();
    const answer = await (await test.post("test")).json();
    expect(answer).toMatchObject({ lastTest: { state: "sent", text: "Mandado a las 12:00", preview: null } });
    expect(test.google.messages[0]).toContain(`From: ${mailbox}\r\nTo: ${mailbox}\r\n`);
    const entry = await lastEntry(test);
    expect(entry && phraseOf(entry)).toBe("Mandó un correo de prueba");
    expect(entry?.outcome).toBe("done");
    expect(JSON.stringify(entry)).toContain("use_id");
    expect(JSON.stringify(entry)).not.toMatch(/negocio@|Prueba del correo/);
  });

  it("RF-CR-13: cut by Google: it says so, forgets the mailbox, opens one anomaly and leaves the copies alone", async () => {
    const test = await connectedMail({ answers: cutAnswer });
    const dir = secretsDirOf(test.app.filesDir);
    await writeSecret(dir, "drive-token", "refresco-de-drive");
    await Promise.all([test.post("test"), test.post("test")]);
    expect(await test.shown()).toMatchObject({ connection: "disconnected", mailbox: null });
    expect(await readSecret(dir, "drive-token", {})).toBe("refresco-de-drive");
    expect(test.google.revoked).toEqual([]);
    const cut = (await shownAnomalies(test.app)).filter(({ title }) => title.startsWith("Google cortó"));
    expect(cut).toMatchObject([
      { kind: "security", title: "Google cortó el permiso para mandar correos", origin: "/secrets" },
    ]);
    expect(JSON.stringify(cut)).not.toContain(mailbox);
    expect(await (await test.post("test")).json()).toMatchObject({ code: "mail_not_connected" });
  });

  it("RF-CR-13: a mailbox connected again while the last mail was finding the cut stays", async () => {
    const again = JSON.stringify({
      address: mailbox,
      refreshToken: "refresco-nuevo",
      since: "2026-12-16T15:00:00.000Z",
    });
    let dir = "";
    const token = async (): Promise<Response> => {
      await writeSecret(dir, "mail-token", again);
      return cutAnswer.token();
    };
    const test = await connectedMail({ answers: { token } });
    dir = secretsDirOf(test.app.filesDir);
    await test.post("test");
    expect(await readSecret(dir, "mail-token", {})).toBe(again);
  });

  it("RF-CR-08 RF-AU-10: one that did not go out is «No se hizo» in Actividad, and the row says why", async () => {
    const test = await connectedMail({ answers: { send: () => new Response("", { status: 429 }) } });
    await test.post("test");
    expect((await test.shown()).lastTest).toEqual({
      state: "failed",
      text: "No salió: el Gmail llegó a su límite de envíos; probá mañana.",
      preview: null,
    });
    expect(await lastEntry(test)).toMatchObject({ outcome: "rejected", outcomeCode: "mail_failed" });
  });

  it("RF-CR-11: past the cap of the shop's day none goes; from its midnight they do", async () => {
    const test = await connectedMail();
    await test.post("test");
    const [row] = await test.app.db.selectFrom("mail").selectAll().execute();
    const earlier = { ...row, asked_at: "2026-12-16T03:00:00.000Z" } as NonNullable<typeof row>;
    const rest = Array.from({ length: securityLimits.mailsPerDay - 1 }, (_, i) => ({
      ...earlier,
      id: `m${i}`,
    }));
    await test.app.db.insertInto("mail").values(rest).execute();
    expect(await (await test.post("test")).json()).toMatchObject({ code: "mail_day_limit" });
    await test.app.db.updateTable("mail").set({ asked_at: "2026-12-16T02:59:59.000Z" }).execute();
    expect((await test.post("test")).status).toBe(200);
  });

  it("ADR-0062 §3: at start, what a stop left on its way is a mail nobody knows about", async () => {
    const test = await connectedMail();
    await test.post("test");
    await test.app.db.updateTable("mail").set({ state: "sending", ended_at: null }).execute();
    const clock = (): Date => new Date("2026-12-16T15:00:01.000Z");
    await onStart({ db: test.app.db, clock, filesDir: test.app.filesDir });
    expect((await test.shown()).lastTest?.text).toBe(
      "No sabemos si salió. Fijate en Enviados del Gmail del negocio.",
    );
  });

  it("ADR-0062 §2: a test sent from another mailbox does not show, and a file that cannot be read is no mailbox", async () => {
    const test = await connectedMail();
    await test.post("test");
    await test.app.db.updateTable("mail").set({ asked_at: "2020-01-01T00:00:00.000Z" }).execute();
    expect((await test.shown()).lastTest).toBeNull();
    await writeSecret(secretsDirOf(test.app.filesDir), "mail-token", "roto");
    expect((await test.shown()).connection).toBe("disconnected");
  });
});
