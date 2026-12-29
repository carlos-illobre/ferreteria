// CU-28 «conectar», «desconectar» (RF-CR-01, RF-CR-03 to RF-CR-05, RF-CR-14, ADR-0062 §2): the way to Google and back, what is not accepted, and disconnecting without touching the copies. Google is
// invented.
import { afterEach, describe, expect, it, vi } from "vitest";
import { entriesOf } from "@backend/app/auditLogFixtures";
import { secretsDirOf, writeSecret } from "@backend/app/secretFiles";
import {
  connectedMail,
  consentOf,
  madeUpClient,
  madeUpRefresh,
  mailActivity,
  mailbox,
  mailTest,
  secretOf,
  type MailConsent,
} from "./mailFixtures";
import { gmailSendScope } from "./mailGoogle";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("connecting", () => {
  it("RF-CR-03 RF-CR-04: it asks only to send, shows the mailbox and tells everyone who may see it", async () => {
    const test = await mailTest();
    await test.post("client", madeUpClient);
    const asked = await consentOf(test);
    expect(asked.get("scope")).toBe(`openid email ${gmailSendScope}`);
    expect(asked.get("access_type")).toBe("offline");
    expect(asked.has("include_granted_scopes")).toBe(false);
    expect(asked.get("redirect_uri")).toBe("http://localhost/api/mail/callback");
    expect(await test.connect()).toBe("/secrets?mail=connected");
    expect(await test.shown()).toMatchObject({
      connection: "connected",
      mailbox: { address: mailbox },
      lastTest: null,
    });
    expect(await test.notices()).toContain("Usuario de prueba conectó el Gmail del negocio.");
    expect((await mailActivity(test)).at(-1)).toEqual(["Conectó el Gmail del negocio", "done", null]);
    expect(JSON.stringify(await entriesOf(test.app.db))).not.toContain(mailbox);
  });

  const codes: Record<string, string> = {
    sharedAccount: "mail_shared_account",
    noSending: "mail_no_sending",
    notConnected: "mail_not_connected",
  };
  it.each<[string, MailConsent, string]>([
    ["an account that enters Ferrebress (RF-CR-01)", { email: "user@example.com" }, "sharedAccount"],
    ["the permission to send unticked", { scope: "openid" }, "noSending"],
    ["no word of the permissions given", { scope: undefined }, "noSending"],
    ["an address Google did not verify", { isVerified: false }, "notConnected"],
    ["no permission that lasts", { refreshToken: undefined }, "notConnected"],
  ])("CU-28: %s: not connected, given back to Google, and it says why", async (_, consent, result) => {
    const test = await connectedMail({ consent });
    expect(await secretOf(test, "mail-token")).toBeUndefined();
    expect(test.google.revoked).toHaveLength(1);
    expect((await mailActivity(test)).at(-1)).toEqual([
      "Conectó el Gmail del negocio",
      "rejected",
      codes[result],
    ]);
    expect(await test.connect()).toBe(`/secrets?mail=${result}`);
  });

  it("CU-28: cancelled at Google, or with keys gone meanwhile, it stays as it was", async () => {
    const test = await mailTest();
    await test.post("client", madeUpClient);
    const back = async (query: string): Promise<string | null> => {
      const state = (await consentOf(test)).get("state");
      if (query === "keys") await test.app.db.deleteFrom("public_setting").execute();
      return (await test.app.request(`/api/mail/callback?${query}&state=${state}`)).headers.get("Location");
    };
    expect(await back("error=access_denied")).toBe("/secrets?mail=notConnected");
    expect(await back("keys")).toBe("/secrets?mail=notConnected");
  });
});

describe("disconnecting", () => {
  it("RF-CR-05: given back to Google and forgotten; the copies' connection stays", async () => {
    const test = await connectedMail();
    await writeSecret(secretsDirOf(test.app.filesDir), "drive-token", "refresco-de-drive");
    expect(await (await test.post("disconnect")).json()).toMatchObject({
      connection: "disconnected",
      mailbox: null,
    });
    expect(test.google.revoked).toEqual([madeUpRefresh]);
    expect(await secretOf(test, "drive-token")).toBe("refresco-de-drive");
    expect(await test.notices()).toContain("Usuario de prueba desconectó el Gmail del negocio.");
    await test.post("disconnect");
    expect((await mailActivity(test)).at(-1)).toEqual([
      "Desconectó el Gmail del negocio",
      "rejected",
      "mail_not_connected",
    ]);
  });
});
