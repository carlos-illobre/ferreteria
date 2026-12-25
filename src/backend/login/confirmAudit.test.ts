// Confirming who acts, and the steps, in the audit (RF-AU-03, RF-AU-10, ADR-0050 §4): the fingerprint again before a
// change of power, on the phone or for a computer, is an entry; a fingerprint that does not match, a phone with
// another account, «No, cancelar» on the phone and «Cancelar» are rejected; the steps that only ask for a challenge or
// a code, or read it, leave nothing.
import { describe, expect, it } from "vitest";
import { entriesOf } from "@backend/app/auditLogFixtures";
import { addPerson } from "@backend/app/roleFixtures";
import { testApp } from "@backend/app/testApp";
import type { AuditEntryDetail } from "@modules/audit/shared/types";
import { softAuthenticator } from "@modules/signin/server/softAuthenticator";
import {
  confirmByFingerprint,
  confirmCode,
  confirmOnPhone,
  onPhone,
  outcomes,
  phone,
  phoneWithFingerprint,
  post,
  request,
} from "./loginAuditFixtures";
import { addPhone } from "./testPhone";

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

  it("RF-AU-10, RF-US-29: confirming a computer is an entry of the phone; refused or with another finger, rejected", async () => {
    const [app, key] = await phoneWithFingerprint();
    expect((await confirmOnPhone(app, key)).status).toBe(200);
    expect((await confirmOnPhone(app, softAuthenticator())).status).toBe(403);
    const code = await confirmCode(app);
    await onPhone(app, "read", { code });
    expect(await (await onPhone(app, "refuse", { code })).json()).toEqual({ isRefused: true });
    expect((await outcomes(app)).slice(1)).toEqual([
      ["login.computerConfirmed", "done", null],
      ["login.computerConfirmed", "rejected", "fingerprint_rejected"],
      ["login.computerConfirmed", "rejected", "confirm_refused"],
    ]);
    expect((await entriesOf(app.db))[1]).toMatchObject({
      userId: app.userId,
      where: { device: "phone", route: "POST /api/login/qr/confirm" },
    });
  });

  const other = "usuario2";
  it("RF-AU-10, RF-US-29: a phone with another account that reads the code is an entry of that account, rejected", async () => {
    const app = await testApp();
    await addPhone(app);
    await addPerson(app, { id: other });
    await app.db.updateTable("session").set({ user_id: other }).where("device", "=", "phone").execute();
    const response = await onPhone(app, "read", { code: await confirmCode(app) });
    expect([response.status, await response.json()]).toMatchObject([403, { code: "code_of_other_account" }]);
    expect(await entriesOf(app.db)).toMatchObject([
      {
        userId: other,
        type: "login.computerConfirmed",
        outcome: "rejected",
        outcomeCode: "code_of_other_account",
      },
    ]);
  });

  it("RF-AU-10: «Cancelar» on the request to confirm is rejected, and answers it was heard", async () => {
    const app = await testApp();
    const cancelled = await app.request("/api/login/confirm/cancelled", post);
    expect([cancelled.status, await cancelled.json()]).toEqual([200, { isCancelled: true }]);
    expect(await outcomes(app)).toEqual([["login.confirmCancelled", "rejected", "confirm_cancelled"]]);
  });
});

describe("the steps of an action", () => {
  it("RF-AU-03: asking for a challenge or a code, or reading it (also one that ran out), leaves nothing", async () => {
    const app = await testApp();
    await addPhone(app);
    await app.request("/api/login/fingerprint/new", phone({}));
    await app.request("/api/login/fingerprint/options", phone({}));
    await app.request("/api/login/confirm/options", phone({}));
    await app.request("/api/login/qr/new", request({}, { Cookie: "" }));
    const code = await confirmCode(app);
    expect((await onPhone(app, "read", { code })).status).toBe(200);
    app.setNow("2026-12-16T15:30:00.000Z");
    expect((await onPhone(app, "read", { code })).status).toBe(410);
    expect(await entriesOf(app.db)).toEqual([] satisfies AuditEntryDetail[]);
  });
});
