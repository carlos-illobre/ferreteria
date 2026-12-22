// CU-20 «desconectar», ADR-0048 §3 (plan C8): disconnecting gives the refresh token back to Google, deletes its file so
// no copy goes to Drive any more, leaves what is in Drive and tells everyone with backups.manage who did it; it asks
// for the permission and a confirmation.
import type * as SecretFiles from "@backend/app/secretFiles";
import { afterEach, describe, expect, it, vi } from "vitest";
import { holdOnly } from "@backend/app/permissionFixtures";
import { backupNotices, connectTestApp, savedToken } from "./connectTestApp";
import { disconnectDrive } from "./disconnectDrive";
import { connectThroughGoogle } from "./driveConnectFixtures";
import { fakeDrive, fakeDriveDeps, fakeGoogleEnv, fakeRefreshToken } from "./drive/driveFixtures";
import { openDrive } from "./drive/openDrive";
import { writeSecret } from "@backend/app/secretFiles";

vi.mock("@backend/app/secretFiles", async (importOriginal) => ({
  ...(await importOriginal<typeof SecretFiles>()),
  secretsDirOf: (filesDir: string) => `${filesDir}/secrets`,
}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

const disconnect = { method: "POST" };

describe("disconnecting Google Drive", () => {
  it("CU-20: the token goes back to Google and its file away; the copies in Drive stay", async () => {
    const { test, google, secretsDir } = await connectTestApp();
    await connectThroughGoogle(test, google);
    const response = await test.request("/api/backup/drive/disconnect", disconnect);
    expect(await response.json()).toEqual({ connection: "disconnected" });
    expect(google.revoked).toEqual([fakeRefreshToken]);
    expect(await savedToken(secretsDir)).toBeUndefined();
    expect(google.drive.files.size).toBe(2);
    const opening = openDrive({ ...fakeDriveDeps(google.drive), env: fakeGoogleEnv, secretsDir });
    await expect(opening).rejects.toMatchObject({ reason: "notConnected" });
  });

  it("RF-CF-13: everyone with backups.manage sees who disconnected it", async () => {
    const { test, google } = await connectTestApp();
    await connectThroughGoogle(test, google);
    test.setNow("2026-12-16T15:01:00.000Z");
    await test.request("/api/backup/drive/disconnect", disconnect);
    expect(await backupNotices(test.db, new Date("2026-12-16T15:01:00.000Z"))).toEqual([
      "Usuario de prueba desconectó Google Drive: se dejan de hacer copias. Las que están en Drive quedan.",
      "Usuario de prueba conectó Google Drive para las copias.",
    ]);
  });

  it("ADR-0048 §3: a token Google no longer knows (the owner took the access away) is deleted all the same", async () => {
    const { test, google, secretsDir } = await connectTestApp();
    await connectThroughGoogle(test, google);
    google.drive.revoked = true;
    await test.request("/api/backup/drive/disconnect", disconnect);
    expect(await savedToken(secretsDir)).toBeUndefined();
  });

  it("CU-20: with nothing connected there is nothing to give back nor to tell", async () => {
    const { test, google } = await connectTestApp();
    const response = await test.request("/api/backup/drive/disconnect", disconnect);
    expect(await response.json()).toEqual({ connection: "disconnected" });
    expect(google.revoked).toEqual([]);
    expect(await backupNotices(test.db)).toEqual([]);
  });

  it("ADR-0048 §3: without an answer from Google, the token is forgotten anyway", async () => {
    const { test, secretsDir } = await connectTestApp();
    await writeSecret(secretsDir, "drive-token", fakeRefreshToken);
    const deps = {
      ...fakeDriveDeps(fakeDrive()),
      fetch: async (): Promise<Response> => {
        throw new TypeError("fetch failed");
      },
    };
    const now = new Date("2026-12-16T15:00:00Z");
    await disconnectDrive({ db: test.db, deps, secretsDir, now, userId: test.userId });
    expect(await savedToken(secretsDir)).toBeUndefined();
  });

  it("RF-US-19, RF-US-29: it asks for backups.manage, and for a confirmation", async () => {
    const { test, google, secretsDir } = await connectTestApp();
    await connectThroughGoogle(test, google);
    await test.db.updateTable("session").set({ confirmed_until: null }).execute();
    const unconfirmed = await test.request("/api/backup/drive/disconnect", disconnect);
    expect(await unconfirmed.json()).toMatchObject({ code: "confirm_needed", permission: "backups.manage" });
    await holdOnly(test, ["params.edit"]);
    const forbidden = await test.request("/api/backup/drive/disconnect", disconnect);
    expect(await forbidden.json()).toMatchObject({ code: "no_permission", permission: "backups.manage" });
    expect(await savedToken(secretsDir)).toBe(fakeRefreshToken);
  });

  it("CU-20: without the copies configured there is no disconnecting from the app", async () => {
    const { test } = await connectTestApp();
    vi.stubEnv("BACKUP_ENVIRONMENT", "");
    const response = await test.request("/api/backup/drive/disconnect", disconnect);
    expect(response.status).toBe(503);
  });
});
