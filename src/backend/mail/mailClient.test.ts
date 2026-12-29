// CU-28, ADR-0062 §2, ADR-0049 §3: the keys of the business Gmail's own Google project: tried first, kept together or not at all, never shown back. Google is invented.
import { afterEach, describe, expect, it, vi } from "vitest";
import { entriesOf } from "@backend/app/auditLogFixtures";
import { openNotice } from "@backend/app/openNotice";
import { connectedMail, madeUpClient, mailActivity, mailTest, secretOf } from "./mailFixtures";

vi.mock("@backend/app/openNotice", { spy: true });

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("the keys of the Google project", () => {
  it("ADR-0049 §3.5, ADR-0062 §2: tried first, kept and told; the secret never comes back", async () => {
    const test = await mailTest();
    expect(await test.shown()).toEqual({
      connection: "noClient",
      clientId: null,
      mailbox: null,
      lastTest: null,
    });
    const answer = await test.post("client", madeUpClient);
    const text = await answer.text();
    expect(JSON.parse(text)).toMatchObject({
      isSaved: true,
      data: { connection: "disconnected", clientId: madeUpClient.id },
    });
    expect(text).not.toContain(madeUpClient.secret);
    expect(await secretOf(test, "mail-client-secret")).toBe(madeUpClient.secret);
    expect(await test.notices()).toEqual([
      "Usuario de prueba cargó las claves de Google del correo del negocio.",
    ]);
    expect(JSON.stringify(await entriesOf(test.app.db))).not.toContain(madeUpClient.secret);
  });

  const noJson = () => new Response("<html>");
  it.each([
    ["Google does not take them", { onTest: null, refusal: "rejected" }],
    [
      "there is no network",
      { onTest: () => Promise.reject(new TypeError("fetch failed")), refusal: "unreachable" },
    ],
    ["Google fails", { onTest: () => new Response("", { status: 503 }), refusal: "unreachable" }],
    ["Google answers something else", { onTest: noJson, refusal: "unreachable" }],
  ])("ADR-0049 §3.5: %s: nothing is kept, and it says why", async (_, { onTest, refusal }) => {
    const test = await mailTest();
    test.google.onTest = onTest;
    const answer = await test.post("client", { ...madeUpClient, secret: "otro-secreto" });
    expect(await answer.json()).toEqual({ isSaved: false, refusal });
    expect([(await test.shown()).connection, await secretOf(test, "mail-client-secret")]).toEqual([
      "noClient",
      undefined,
    ]);
    expect(await mailActivity(test)).toEqual([
      ["Cargó las claves de Google del correo del negocio", "rejected", `secret_${refusal}`],
    ]);
  });

  it("S3 SRV-1: a save that fails on the way leaves the keys there were", async () => {
    const test = await mailTest();
    const fail = () => vi.mocked(openNotice).mockRejectedValueOnce(new Error("database is locked"));
    fail();
    expect((await test.post("client", madeUpClient)).status).toBe(500);
    expect(await secretOf(test, "mail-client-secret")).toBeUndefined();
    await test.post("client", madeUpClient);
    fail();
    expect((await test.post("client", madeUpClient)).status).toBe(500);
    expect(await secretOf(test, "mail-client-secret")).toBe(madeUpClient.secret);
  });

  it("ADR-0062 §2: with the mailbox connected they do not change; an id that is not Google's is refused", async () => {
    const test = await connectedMail();
    expect(await (await test.post("client", madeUpClient)).json()).toMatchObject({ code: "mail_connected" });
    expect((await test.post("client", { ...madeUpClient, id: "https://ejemplo.com" })).status).toBe(400);
  });
});
