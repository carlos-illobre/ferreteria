// Confirming who acts, and the steps, in the audit (RF-AU-03, RF-AU-10, ADR-0050 §4): the fingerprint or Google
// again before a change of power are entries; another Google account, a fingerprint that does not match and
// «Cancelar» are rejected; the steps that only ask for a challenge, a code or Google's address leave nothing.
import { afterEach, describe, expect, it, vi } from "vitest";
import { entriesOf } from "@backend/app/auditEntriesFixtures";
import { testApp } from "@backend/app/testApp";
import type { AuditEntryDetail } from "@modules/audit/shared/types";
import { softAuthenticator } from "@modules/signin/server/softAuthenticator";
import {
  confirmByFingerprint,
  justNow,
  outcomes,
  phone,
  phoneWithFingerprint,
  post,
  request,
} from "./loginAuditFixtures";
import { addPhone } from "./testPhone";
import { confirmWithGoogle } from "./testGoogle";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("confirming who acts in the audit", () => {
  it("RF-AU-10: the fingerprint again is an entry; one that does not match is rejected", async () => {
    const [app, key] = await phoneWithFingerprint();
    expect((await confirmByFingerprint(app, key)).status).toBe(200);
    expect((await confirmByFingerprint(app, softAuthenticator())).status).toBe(403);
    expect((await outcomes(app)).slice(1)).toEqual([
      ["login.confirmedFingerprint", "done", null],
      ["login.confirmedFingerprint", "rejected", "fingerprint_rejected"],
    ]);
  });

  it("RF-AU-10: Google again is an entry; another Google account, or too late, is rejected", async () => {
    const app = await testApp();
    await confirmWithGoogle(app, { email: "user@example.com", authTime: justNow });
    await confirmWithGoogle(app, { email: "usuario2@ejemplo.com", authTime: justNow });
    await confirmWithGoogle(app, { email: "user@example.com", authTime: justNow - 3600 });
    expect(await outcomes(app)).toEqual([
      ["login.confirmedGoogle", "done", null],
      ["login.confirmedGoogle", "rejected", "other_account"],
      ["login.confirmedGoogle", "rejected", "not_confirmed"],
    ]);
    expect((await entriesOf(app.db))[0]).toMatchObject({
      userId: app.userId,
      where: { device: "computer", route: "GET /api/login/google/callback" },
    });
  });

  it("RF-AU-10: «Cancelar» on the request to confirm is rejected, and answers it was heard", async () => {
    const app = await testApp();
    const cancelled = await app.request("/api/login/confirm/cancelled", post);
    expect([cancelled.status, await cancelled.json()]).toEqual([200, { isCancelled: true }]);
    expect(await outcomes(app)).toEqual([["login.confirmCancelled", "rejected", "confirm_cancelled"]]);
  });
});

describe("the steps of an action", () => {
  it("RF-AU-03: asking for a challenge, a code or Google's address leaves nothing", async () => {
    const app = await testApp();
    await addPhone(app);
    await app.request("/api/login/fingerprint/new", phone({}));
    await app.request("/api/login/fingerprint/options", phone({}));
    await app.request("/api/login/confirm/options", phone({}));
    await app.request("/api/login/qr/new", request({}, { Cookie: "" }));
    await app.request("/api/login/confirm/google", { ...post, body: JSON.stringify({ back: "/admin" }) });
    expect(await entriesOf(app.db)).toEqual([] satisfies AuditEntryDetail[]);
  });
});
