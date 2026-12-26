// The owner's rule (RF-US-01, RF-US-02, RF-US-09; ADR-0031 §3 to §5): a fingerprint lets in only while the Google
// account it belongs to is authorized in the app. Its email taken away, the same valid fingerprint opens nothing, on the
// phone nor on a computer through its code, even if its session and its passkey were still there.
import { describe, expect, it } from "vitest";
import { entriesOf } from "@backend/app/auditLogFixtures";
import type { TestApp } from "@backend/app/testApp";
import type { ComputerCode } from "@modules/signin/shared/types";
import { challengeOf, onPhone, phone, phoneWithFingerprint, request } from "./loginAuditFixtures";

const takeAway = async ({ db, userId }: TestApp): Promise<void> => {
  const removed_at = "2026-12-16T15:00:30.000Z";
  await db.updateTable("authorized_user").set({ removed_at }).where("id", "=", userId).execute();
};
const computer = (app: TestApp, step: string, body: object = {}): Promise<Response> =>
  app.request(`/api/login/qr/${step}`, request(body, { Cookie: "" }));

describe("a valid fingerprint of an account no longer authorized", () => {
  it("RF-US-01, RF-US-09: does not unlock the phone", async () => {
    const [app, key] = await phoneWithFingerprint();
    const asked = await app.request("/api/login/fingerprint/options", phone({}));
    const assertion = key.assert(await challengeOf(asked));
    await takeAway(app);
    expect((await app.request("/api/login/fingerprint/unlock", phone(assertion))).status).toBe(401);
    expect((await app.request("/api/login/fingerprint/options", phone({}))).status).toBe(401);
  });

  it("RF-US-01, RF-US-02: does not let a computer in through its code", async () => {
    const [app, key] = await phoneWithFingerprint();
    const { code, secret } = (await (await computer(app, "new")).json()) as ComputerCode;
    await onPhone(app, "read", { code });
    const assertion = key.assert(await challengeOf(await onPhone(app, "options", { code })));
    await takeAway(app);
    const refused = await onPhone(app, "approve", { code, assertion });
    expect([refused.status, await refused.json()]).toMatchObject([403, { code: "account_not_authorized" }]);
    expect((await computer(app, "enter", { secret })).status).toBe(410);
  });

  it("RF-US-01, RF-US-02: approved a moment before it was taken away, the computer's session opens nothing", async () => {
    const [app, key] = await phoneWithFingerprint();
    const { code, secret } = (await (await computer(app, "new")).json()) as ComputerCode;
    await onPhone(app, "read", { code });
    const assertion = key.assert(await challengeOf(await onPhone(app, "options", { code })));
    expect((await onPhone(app, "approve", { code, assertion })).status).toBe(200);
    await takeAway(app);
    const entered = await computer(app, "enter", { secret });
    const cookie = String(entered.headers.getSetCookie()[0]).replace(/;.*/, "");
    const account = await app.request("/api/login/account", { headers: { Cookie: cookie } });
    expect([account.status, await account.json()]).toMatchObject([401, { code: "account_removed" }]);
  });

  it("RF-US-01, RF-US-02, RF-AU-09: nor from a phone nobody is signed in to, which leaves nothing in the activity; authorized, it gets in and says who", async () => {
    const [app, key] = await phoneWithFingerprint();
    const signedOut = async (step: string, body: object): Promise<Response> =>
      app.request(`/api/login/qr/${step}`, request(body, { Cookie: "" }));
    const put = async (): Promise<[Response, string]> => {
      const { code, secret } = (await (await computer(app, "new")).json()) as ComputerCode;
      const assertion = key.assert(await challengeOf(await signedOut("options", { code })));
      return [await signedOut("approve", { code, assertion }), secret];
    };
    const [approved, secret] = await put();
    expect(approved.status).toBe(200);
    expect((await computer(app, "enter", { secret })).status).toBe(200);
    const entries = await entriesOf(app.db);
    expect(entries.at(-2)?.where.sessionRef).toBeTruthy();
    expect(entries.slice(1)).toMatchObject([
      // One fingerprint, both devices in: the phone's entry names its new session.
      { type: "login.phoneAndComputer", userId: app.userId, where: { device: "phone" } },
      { type: "login.signedInQr", userId: app.userId, where: { device: "computer" } },
    ]);
    await takeAway(app);
    expect((await put())[0].status).toBe(403);
    expect(await entriesOf(app.db)).toHaveLength(entries.length);
  });
});
