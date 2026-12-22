// RF-CF-08, CU-20 «conectar» (plan C8): Drive connects only with the owner's verified account, drive.file and a refresh
// token. Another account's tokens are given back to Google; the owner's unusable grant is only dropped (giving it back
// would end the owner's whole grant). Cancelling, unticking Drive or a Drive that refuses: nothing is saved nor any
// notice left, and a connection already kept stays; the screen never learns which account is the owner's.
import type * as SecretFiles from "@backend/app/secretFiles";
import { afterEach, describe, expect, it, vi } from "vitest";
import { backupNotices, connectTestApp, savedToken, type ConnectTest } from "./connectTestApp";
import {
  backFromGoogle,
  connectThroughGoogle,
  startConnect,
  type GoogleConsent,
} from "./driveConnectFixtures";
import { fakeAccessToken, fakeRefreshToken } from "./drive/driveFixtures";

vi.mock("@backend/app/secretFiles", async (importOriginal) => ({
  ...(await importOriginal<typeof SecretFiles>()),
  secretsDirOf: (filesDir: string) => `${filesDir}/secrets`,
}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

const nothingKept = async ({ test, google, secretsDir }: ConnectTest): Promise<void> => {
  expect(await savedToken(secretsDir)).toBeUndefined();
  expect(await test.db.selectFrom("backup_drive").select("folder_id").execute()).not.toContainEqual({
    folder_id: expect.any(String),
  });
  expect(await backupNotices(test.db)).toEqual([]);
  expect(google.drive.files.size).toBe(0);
};

describe("connecting Google Drive, refused", () => {
  it.each<[string, GoogleConsent, { result: string; given: string[] }]>([
    [
      "another account",
      { email: "usuario2@ejemplo.com" },
      { result: "otherAccount", given: [fakeRefreshToken] },
    ],
    [
      "another account, without a refresh token",
      { email: "usuario2@ejemplo.com", hasRefreshToken: false },
      { result: "otherAccount", given: [fakeAccessToken] },
    ],
    [
      "the owner's email, not verified by Google",
      { isVerified: false },
      { result: "otherAccount", given: [fakeRefreshToken] },
    ],
    ["the owner, with Drive unticked", { hasDriveFile: false }, { result: "notConnected", given: [] }],
    [
      "the owner, when Google does not say what it granted",
      { listsScopes: false },
      { result: "notConnected", given: [] },
    ],
    ["the owner, without a refresh token", { hasRefreshToken: false }, { result: "notConnected", given: [] }],
  ])("RF-CF-08: %s connects nothing and saves nothing", async (_, consent, { result, given }) => {
    const connect = await connectTestApp(consent);
    const { callback } = await connectThroughGoogle(connect.test, connect.google);
    expect(callback.headers.get("Location")).toBe(`/admin?drive=${result}`);
    expect(connect.google.revoked).toEqual(given);
    await nothingKept(connect);
  });

  it("RF-CF-08: the owner's account is the one of OWNER_EMAIL, whatever its capitals", async () => {
    const connect = await connectTestApp({ email: "Usuario1@Ejemplo.com" });
    const { callback } = await connectThroughGoogle(connect.test, connect.google);
    expect(callback.headers.get("Location")).toBe("/admin?drive=connected");
  });

  it("CU-20: cancelling at Google connects nothing, and Google is not asked for anything", async () => {
    const connect = await connectTestApp();
    const { consent } = await startConnect(connect.test, connect.google);
    const state = consent.searchParams.get("state");
    const callback = await backFromGoogle(connect.test, consent, `error=access_denied&state=${state}`);
    expect(callback.headers.get("Location")).toBe("/admin?drive=notConnected");
    expect(connect.google.traded).toEqual([]);
    await nothingKept(connect);
  });

  it("CU-20: a code Google does not take connects nothing", async () => {
    const connect = await connectTestApp();
    const { consent } = await startConnect(connect.test, connect.google);
    const state = consent.searchParams.get("state");
    const callback = await backFromGoogle(connect.test, consent, `code=otro-codigo&state=${state}`);
    expect(callback.headers.get("Location")).toBe("/admin?drive=notConnected");
    await nothingKept(connect);
  });

  it("ADR-0048 §3.4: a Drive that refuses to make the folder keeps nothing", async () => {
    const connect = await connectTestApp();
    connect.google.drive.fail(403, { on: "/drive/v3/files" });
    const { callback } = await connectThroughGoogle(connect.test, connect.google);
    expect(callback.headers.get("Location")).toBe("/admin?drive=notConnected");
    expect(connect.google.revoked).toEqual([]);
    expect(await savedToken(connect.secretsDir)).toBeUndefined();
    expect(await backupNotices(connect.test.db)).toEqual([]);
  });

  it("ADR-0048 §3.5: reconnecting while Drive refuses to show the saved folder leaves the connection as it was", async () => {
    const connect = await connectTestApp();
    await connectThroughGoogle(connect.test, connect.google);
    const before = await connect.test.db.selectFrom("backup_drive").selectAll().execute();
    connect.google.drive.fail(403, { on: "/drive/v3/files/" });
    const { callback } = await connectThroughGoogle(connect.test, connect.google);
    expect(callback.headers.get("Location")).toBe("/admin?drive=notConnected");
    expect(connect.google.revoked).toEqual([]);
    expect(await savedToken(connect.secretsDir)).toBe(fakeRefreshToken);
    expect(await connect.test.db.selectFrom("backup_drive").selectAll().execute()).toEqual(before);
  });
});

describe("connecting Google Drive, when the app itself fails", () => {
  it("ADR-0046: a fault that is not Google's is not hidden as «No se conectó», and nothing is saved", async () => {
    const connect = await connectTestApp();
    await connect.test.db.schema.dropTable("backup_drive").execute();
    const { callback } = await connectThroughGoogle(connect.test, connect.google);
    expect(callback.status).toBe(500);
    expect(await savedToken(connect.secretsDir)).toBeUndefined();
  });
});
