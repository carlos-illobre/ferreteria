// ADR-0048 §3.1, RF-US-29, CU-20 (plan C8): the state of «Conectar Google Drive» belongs to the session that started
// it, works once and lasts driveConnectStateMinutes; starting asks for backups.manage and a confirmation; without the
// copies configured on the server there is nothing to start.
import type * as SecretFiles from "@backend/app/secretFiles";
import { afterEach, describe, expect, it, vi } from "vitest";
import { confirmedNow } from "@backend/app/confirmFixtures";
import { addSession } from "@backend/app/eventsFixtures";
import { holdOnly } from "@backend/app/permissionFixtures";
import { securityLimits } from "@shared/security/securityLimits";
import { connectTestApp, savedToken } from "./connectTestApp";
import { backFromGoogle, connectThroughGoogle, fakeCode, startConnect } from "./driveConnectFixtures";

vi.mock("@backend/app/secretFiles", async (importOriginal) => ({
  ...(await importOriginal<typeof SecretFiles>()),
  secretsDirOf: (filesDir: string) => `${filesDir}/secrets`,
}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

const minutesLater = (minutes: number): string =>
  new Date(Date.parse("2026-12-16T15:00:00.000Z") + minutes * 60_000).toISOString();

describe("the state of connecting Google Drive", () => {
  it("ADR-0048 §3.1: another session cannot use it, and it is gone for the one that started it", async () => {
    const { test, google, secretsDir } = await connectTestApp();
    const other = await addSession(test, "computer");
    const { consent } = await startConnect(test, google);
    const back = `/api/backup/drive/callback?code=${fakeCode}&state=${consent.searchParams.get("state")}`;
    const stolen = await test.request(back, { headers: other });
    expect(stolen.headers.get("Location")).toBe("/admin?drive=notConnected");
    const own = await backFromGoogle(test, consent);
    expect(own.headers.get("Location")).toBe("/admin?drive=notConnected");
    expect(google.traded).toEqual([]);
    expect(await savedToken(secretsDir)).toBeUndefined();
  });

  it("ADR-0048 §3.1: it works once", async () => {
    const { test, google } = await connectTestApp();
    const { consent } = await connectThroughGoogle(test, google);
    const again = await backFromGoogle(test, consent);
    expect(again.headers.get("Location")).toBe("/admin?drive=notConnected");
    expect(google.traded).toHaveLength(1);
  });

  it.each([
    [securityLimits.driveConnectStateMinutes - 1, "connected"],
    [securityLimits.driveConnectStateMinutes, "notConnected"],
  ])("RF-CF-17: %i minutes after starting, the return is %s", async (minutes, result) => {
    const { test, google } = await connectTestApp();
    const { consent } = await startConnect(test, google);
    test.setNow(minutesLater(minutes));
    const back = await backFromGoogle(test, consent);
    expect(back.headers.get("Location")).toBe(`/admin?drive=${result}`);
  });

  it("ADR-0048 §3.1: starting again leaves the earlier start alive until its minutes", async () => {
    const { test, google } = await connectTestApp();
    const first = await startConnect(test, google);
    await startConnect(test, google);
    google.nonce = String(first.consent.searchParams.get("nonce"));
    const back = await backFromGoogle(test, first.consent);
    expect(back.headers.get("Location")).toBe("/admin?drive=connected");
  });

  it("ADR-0048 §3.1: a state nobody started, or none, connects nothing", async () => {
    const { test, google } = await connectTestApp();
    const { consent } = await startConnect(test, google);
    for (const query of [`code=${fakeCode}&state=inventado`, `code=${fakeCode}`]) {
      const back = await backFromGoogle(test, consent, query);
      expect(back.headers.get("Location")).toBe("/admin?drive=notConnected");
    }
    expect(google.traded).toEqual([]);
  });

  it("ADR-0048 §3.1: an abandoned start is dropped when another one starts after its minutes", async () => {
    const { test, google } = await connectTestApp();
    const first = await startConnect(test, google);
    test.setNow(minutesLater(securityLimits.driveConnectStateMinutes + 1));
    await confirmedNow(test, minutesLater(securityLimits.driveConnectStateMinutes + 5));
    const second = await connectThroughGoogle(test, google);
    expect(second.callback.headers.get("Location")).toBe("/admin?drive=connected");
    const back = await backFromGoogle(test, first.consent);
    expect(back.headers.get("Location")).toBe("/admin?drive=notConnected");
  });
});

describe("who may connect Google Drive", () => {
  it("RF-US-19, RF-US-24: without backups.manage, no start; losing it meanwhile, the return connects nothing", async () => {
    const { test, google, secretsDir } = await connectTestApp();
    const { consent } = await startConnect(test, google);
    await holdOnly(test, ["params.edit"]);
    const start = await test.request("/api/backup/drive/connect", { method: "POST" });
    expect(await start.json()).toMatchObject({ code: "no_permission", permission: "backups.manage" });
    expect((await backFromGoogle(test, consent)).status).toBe(403);
    expect(google.traded).toEqual([]);
    expect(await savedToken(secretsDir)).toBeUndefined();
  });

  it("RF-US-29: without confirming who acts, the start answers confirm_needed and Google is not reached", async () => {
    const { test } = await connectTestApp();
    await test.db.updateTable("session").set({ confirmed_until: null }).execute();
    const start = await test.request("/api/backup/drive/connect", { method: "POST" });
    expect(start.status).toBe(403);
    expect(await start.json()).toMatchObject({ code: "confirm_needed", permission: "backups.manage" });
  });

  it.each(["BACKUP_APP", "BACKUP_ENVIRONMENT", "OWNER_EMAIL", "GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"])(
    "CU-20: without %s the copies are not configured: no start, and a return connects nothing",
    async (missing) => {
      const { test, google } = await connectTestApp();
      const { consent } = await startConnect(test, google);
      vi.stubEnv(missing, "");
      const start = await test.request("/api/backup/drive/connect", { method: "POST" });
      expect(start.status).toBe(503);
      expect(await start.json()).toEqual({
        code: "backups_unconfigured",
        message: "The copies are not configured on this server.",
      });
      const back = await backFromGoogle(test, consent);
      expect(back.headers.get("Location")).toBe("/admin?drive=notConnected");
    },
  );
});
