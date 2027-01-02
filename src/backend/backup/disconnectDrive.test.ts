// CU-20 «desconectar», ADR-0048 §3 (plan C8): disconnecting gives the refresh token back to Google, deletes its file so
// no copy goes to Drive any more, leaves what is in Drive and tells everyone with backups.view who did it; it asks
// for the permission and a confirmation.
import { afterEach, describe, expect, it, vi } from "vitest";
import { holdOnly } from "@backend/app/permissionFixtures";
import { postJson } from "@backend/app/postJson";
import { backupNotices, connectTestApp, savedToken } from "./connectTestApp";
import { disconnectDrive } from "./disconnectDrive";
import { connectThroughGoogle } from "./driveConnectFixtures";
import { fakeDrive, fakeDriveDeps, fakeGoogleEnv, fakeRefreshToken } from "./drive/driveFixtures";
import { openDrive } from "./drive/openDrive";
import { writeSecret } from "@backend/app/secretFiles";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

const disconnect = postJson({});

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

  it("RF-CF-13: everyone with backups.view sees who disconnected it", async () => {
    const { test, google } = await connectTestApp();
    await connectThroughGoogle(test, google);
    test.setNow("2026-12-16T15:01:00.000Z");
    await test.request("/api/backup/drive/disconnect", disconnect);
    expect(await backupNotices(test.db, new Date("2026-12-16T15:01:00.000Z"))).toEqual([
      "Usuario de prueba desconectó Google Drive: ahí no se guardan más copias. Las que están quedan.",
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
    await disconnectDrive({ db: test.db, deps, filesDir: test.filesDir, now, userId: test.userId, slot: 1 });
    expect(await savedToken(secretsDir)).toBeUndefined();
  });

  it("RF-US-19, RF-US-29: it asks for backups.drives, and for a confirmation", async () => {
    const { test, google, secretsDir } = await connectTestApp();
    await connectThroughGoogle(test, google);
    await test.db.updateTable("session").set({ confirmed_until: null }).execute();
    const unconfirmed = await test.request("/api/backup/drive/disconnect", disconnect);
    expect(await unconfirmed.json()).toMatchObject({ code: "confirm_needed", permission: "backups.drives" });
    await holdOnly(test, ["params.edit"]);
    const forbidden = await test.request("/api/backup/drive/disconnect", disconnect);
    expect(await forbidden.json()).toMatchObject({ code: "no_permission", permission: "backups.drives" });
    expect(await savedToken(secretsDir)).toBe(fakeRefreshToken);
  });

  it("CU-20: without the copies configured there is no disconnecting from the app", async () => {
    const { test } = await connectTestApp();
    vi.stubEnv("GOOGLE_CLIENT_ID", "");
    const response = await test.request("/api/backup/drive/disconnect", disconnect);
    expect(response.status).toBe(503);
  });
});
