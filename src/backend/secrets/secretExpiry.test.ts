// RF-CF-27, ADR-0049 §3.7: the GitHub token's expiry, as GitHub tells it in its answers: kept when it is loaded and
// refreshed at start and whenever GitHub is asked. GitHub is an invented fetch. Its anomaly: app/secretExpiry.test.ts.
import { afterEach, describe, expect, it, vi } from "vitest";
import { issueTarget, githubIssues } from "@backend/app/githubIssues";
import { secretsDirOf, writeSecret } from "@backend/app/secretFiles";
import { dailyTask } from "@backend/daily/secretExpiry";
import type { TestApp } from "@backend/app/testApp";
import type { SecretsData } from "@shared/secrets/types";
import { onStart } from "./onStart";
import { deleteToken, fakeGithub, madeUpToken, saveToken, secretsApp } from "./secretsFixtures";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const expiring = (at: string) => fakeGithub({ headers: { "github-authentication-token-expiration": at } });
const screenAt = async (app: TestApp, now: string): Promise<SecretsData> => {
  app.setNow(now);
  return (await app.request("/api/secrets/secrets")).json() as Promise<SecretsData>;
};
const expiryIn = (data: SecretsData) => data.secrets[0]?.expiry;
const clock = (): Date => new Date("2026-12-16T15:00:00.000Z");
const started = async ({ db, filesDir }: TestApp): Promise<void> => {
  const later = await onStart({ db, filesDir, clock });
  await later();
};

describe("the day a key expires", () => {
  it.each([
    ["2027-12-29 15:04:05 UTC", "2027-12-29T15:04:05.000Z"],
    ["2027-12-29 15:04:05 -0300", "2027-12-29T18:04:05.000Z"],
  ])("RF-CF-27: loaded, the screen says what GitHub answered (%s)", async (told, at) => {
    const app = await secretsApp();
    expiring(told);
    await saveToken(app);
    const data = await screenAt(app, "2026-12-16T16:00:00.000Z");
    expect(expiryIn(data)).toEqual({ at, stage: "far" });
  });

  it.each([
    [{}],
    [{ "github-authentication-token-expiration": "never" }],
    [{ "github-authentication-token-expiration": "2027-13-45 15:04:05 UTC" }],
  ])("RF-CF-27: one that does not expire, or a day nobody can read (%j), says nothing", async (headers) => {
    const app = await secretsApp();
    fakeGithub({ headers });
    await saveToken(app);
    expect(expiryIn(await screenAt(app, "2026-12-16T16:00:00.000Z"))).toBeUndefined();
  });

  it("RF-CF-27: a key refused leaves the day of the one in use", async () => {
    const app = await secretsApp();
    expiring("2027-01-29 15:00:00 UTC");
    await saveToken(app);
    fakeGithub({
      write: 403,
      headers: { "github-authentication-token-expiration": "2027-12-29 15:00:00 UTC" },
    });
    await saveToken(app, "github_pat_otro5678");
    expect(expiryIn(await screenAt(app, "2026-12-16T16:00:00.000Z"))?.at).toBe("2027-01-29T15:00:00.000Z");
  });

  it("RF-CF-27: deleted, its day goes with it", async () => {
    const app = await secretsApp();
    expiring("2027-12-29 15:00:00 UTC");
    await saveToken(app);
    await deleteToken(app);
    expect(expiryIn(await screenAt(app, "2026-12-16T16:00:00.000Z"))).toBeUndefined();
    expect(await app.db.selectFrom("secret_expiry").selectAll().execute()).toEqual([]);
  });
});

describe("a key loaded before the app knew its day", () => {
  it.each(["produccion", "pruebas"])("RF-CF-27: it is asked once the server listens (%s)", async (name) => {
    const app = await secretsApp();
    vi.stubEnv("BACKUP_ENVIRONMENT", name);
    await writeSecret(secretsDirOf(app.filesDir), "github-issues-token", madeUpToken);
    const fetcher = expiring("2027-12-29 15:00:00 UTC");
    await started(app);
    expect(fetcher.mock.calls.map(([url, init]) => [init?.method, url])).toEqual([
      ["GET", "https://api.github.com/repos/someone/somewhere"],
    ]);
    expect(expiryIn(await screenAt(app, "2026-12-16T16:00:00.000Z"))?.at).toBe("2027-12-29T15:00:00.000Z");
  });

  it("RF-CF-27: the task of the day looks too: near its day, it opens the anomaly; taken out of the env by hand, it closes", async () => {
    const app = await secretsApp();
    vi.stubEnv("BACKUP_ENVIRONMENT", "produccion");
    vi.stubEnv("GITHUB_ISSUES_TOKEN", madeUpToken);
    expiring("2026-12-20 15:00:00 UTC");
    const open = () => app.db.selectFrom("anomaly").select("type").where("closed_at", "is", null).execute();
    await dailyTask({ ...app, clock });
    expect(await open()).toEqual([{ type: "keyExpiring" }]);
    // Changed by hand for one that does not expire, then taken out.
    fakeGithub();
    await dailyTask({ ...app, clock });
    expect(await open()).toEqual([]);
    expiring("2026-12-20 15:00:00 UTC");
    await dailyTask({ ...app, clock });
    vi.stubEnv("GITHUB_ISSUES_TOKEN", "");
    await dailyTask({ ...app, clock });
    expect(await open()).toEqual([]);
  });

  it("RF-CF-26: preproduction, or an environment nobody knows, never asks at start", async () => {
    const app = await secretsApp();
    vi.stubEnv("BACKUP_ENVIRONMENT", "preproduccion");
    await writeSecret(secretsDirOf(app.filesDir), "github-issues-token", madeUpToken);
    const fetcher = expiring("2027-12-29 15:00:00 UTC");
    await started(app);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("RNF-31: without a key, or with GitHub not answering, the start goes on", async () => {
    const app = await secretsApp();
    vi.stubEnv("BACKUP_ENVIRONMENT", "produccion");
    const down = vi.fn<typeof fetch>(async () => Promise.reject(new TypeError("fetch failed")));
    vi.stubGlobal("fetch", down);
    await started(app);
    expect(down).not.toHaveBeenCalled();
    await writeSecret(secretsDirOf(app.filesDir), "github-issues-token", madeUpToken);
    await started(app);
    expect(down).toHaveBeenCalledOnce();
  });

  it("RF-CF-27: asking GitHub for anything refreshes it, but not for a key replaced meanwhile", async () => {
    const app = await secretsApp();
    const dir = secretsDirOf(app.filesDir);
    await writeSecret(dir, "github-issues-token", madeUpToken);
    const answers = (day: string) => async () =>
      Response.json(
        { state: "open" },
        { headers: { "github-authentication-token-expiration": `${day} 15:00:00 UTC` } },
      );
    await githubIssues.isClosed(1, await issueTarget({ ...app, env: {}, clock }, answers("2027-12-29")));
    const old = await issueTarget({ ...app, env: {}, clock }, answers("2027-01-01"));
    await writeSecret(dir, "github-issues-token", "github_pat_otro5678");
    await githubIssues.isClosed(1, old);
    expect(expiryIn(await screenAt(app, "2026-12-16T16:00:00.000Z"))?.at).toBe("2027-12-29T15:00:00.000Z");
  });

  it("RF-LP-02: an issue opened is never lost because its key's day could not be kept", async () => {
    const heard = async (): Promise<void> => Promise.reject(new Error("locked"));
    const fetcher = async () =>
      Response.json(
        { number: 12 },
        { headers: { "github-authentication-token-expiration": "2027-12-29 15:00:00 UTC" } },
      );
    const target = { token: madeUpToken, repository: "someone/somewhere", fetch: fetcher, heard };
    expect(await githubIssues.open({ title: "Lector", body: "" }, target)).toBe(12);
  });
});
