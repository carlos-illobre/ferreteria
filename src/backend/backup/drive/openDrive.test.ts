// ADR-0048 §3.3 and §9.3 (plan C7): Drive is opened with the refresh token of data/secrets/ and the sign-in's
// Google client; the access token lives only in memory, and no token ever reaches a log, an error nor an address.
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { writeSecret } from "@backend/app/secretFiles";
import { fakeAccessToken, fakeDrive, fakeDriveDeps, fakeGoogleEnv, fakeRefreshToken } from "./driveFixtures";
import type { DriveError } from "./driveError";
import { openDrive } from "./openDrive";

const connected = async (token = fakeRefreshToken): Promise<string> => {
  const dir = join(mkdtempSync(join(tmpdir(), "drive-")), "secrets");
  await writeSecret(dir, "drive-token", token);
  return dir;
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("openDrive", () => {
  it("RF-CF-05: the refresh token gives an access token, sent only in the Authorization header", async () => {
    const drive = fakeDrive();
    const client = await openDrive({
      ...fakeDriveDeps(drive),
      env: fakeGoogleEnv,
      secretsDir: await connected(),
    });
    expect(await client.space()).toEqual({ usedBytes: 0, limitBytes: 15_000_000_000 });
    expect(drive.calls).toEqual([
      "POST https://oauth2.googleapis.com/token",
      "GET https://www.googleapis.com/drive/v3/about?fields=storageQuota(usage,limit)",
    ]);
  });

  it.each([
    ["the Google client", {}, true],
    ["its secret", { GOOGLE_CLIENT_ID: fakeGoogleEnv.GOOGLE_CLIENT_ID }, true],
    ["the refresh token", fakeGoogleEnv, false],
  ])("CU-20: without %s, Drive is not connected and Google is not asked", async (_, env, hasToken) => {
    const drive = fakeDrive();
    const secretsDir = hasToken ? await connected() : join(tmpdir(), "nada-guardado");
    await expect(openDrive({ ...fakeDriveDeps(drive), env, secretsDir })).rejects.toMatchObject({
      reason: "notConnected",
    });
    expect(drive.calls).toEqual([]);
  });

  it("ADR-0048 §3: the owner took the access away (invalid_grant): Drive is cut", async () => {
    const drive = fakeDrive();
    drive.revoked = true;
    const opening = openDrive({ ...fakeDriveDeps(drive), env: fakeGoogleEnv, secretsDir: await connected() });
    await expect(opening).rejects.toMatchObject({ reason: "accessCut", status: 400 });
  });

  it("RF-CF-13: a client Google does not know, or an answer without a token, is a refusal", async () => {
    const env = { ...fakeGoogleEnv, GOOGLE_CLIENT_SECRET: "otro-secreto" };
    const secretsDir = await connected();
    await expect(openDrive({ ...fakeDriveDeps(fakeDrive()), env, secretsDir })).rejects.toMatchObject({
      reason: "driveRefused",
      status: 401,
    });
    const empty = { ...fakeDriveDeps(fakeDrive()), fetch: async () => new Response("{}") };
    await expect(openDrive({ ...empty, env: fakeGoogleEnv, secretsDir })).rejects.toMatchObject({
      reason: "driveRefused",
    });
  });

  it("ADR-0049 §3: no token reaches a log, an error nor an address, even when everything fails", async () => {
    const logged = (["log", "info", "warn", "error", "debug"] as const).map((level) =>
      vi.spyOn(console, level),
    );
    const drive = fakeDrive();
    const secretsDir = await connected();
    const client = await openDrive({ ...fakeDriveDeps(drive), env: fakeGoogleEnv, secretsDir });
    const failureOf = (operation: () => Promise<unknown>): Promise<DriveError | undefined> =>
      operation().then(
        () => undefined,
        (error: unknown) => error as DriveError,
      );
    drive.fail(500, { times: 4 });
    const failures = [await failureOf(() => client.space())];
    drive.fail("network", { times: 4 });
    failures.push(await failureOf(() => client.trash("archivo-1")));
    drive.revoked = true;
    failures.push(
      await failureOf(() => openDrive({ ...fakeDriveDeps(drive), env: fakeGoogleEnv, secretsDir })),
    );
    expect(failures.map((error) => error?.reason)).toEqual(["unreachable", "unreachable", "accessCut"]);
    const seen = failures.map((error) => `${String(error)} ${error?.stack} ${JSON.stringify(error)}`);
    const written = [
      ...seen,
      ...drive.calls,
      ...logged.flatMap((spy) => spy.mock.calls.flat().map(String)),
    ].join(" ");
    expect(written).not.toContain(fakeAccessToken);
    expect(written).not.toContain(fakeRefreshToken);
    expect(written).not.toContain(fakeGoogleEnv.GOOGLE_CLIENT_SECRET);
  });
});
