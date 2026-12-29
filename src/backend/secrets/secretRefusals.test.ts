// ADR-0049 §3.5, ADR-0025 §4 (plan T3): a GitHub token that does not pass its test is not kept and the answer says
// why: GitHub does not take it, it cannot reach the repository's issues, the repository is not loaded yet, or GitHub
// does not answer (RNF-31). Each refusal goes to the audit, rejected with why (RF-AU-10). GitHub is an invented fetch.
import { afterEach, describe, expect, it, vi } from "vitest";
import { entriesOf, phraseOf } from "@backend/app/auditLogFixtures";
import { secretSettings } from "@shared/secrets/secretSettings";
import type { SaveSecretAnswer } from "@shared/secrets/types";
import {
  deleteToken,
  fakeGithub,
  saveToken,
  savedToken,
  secretNotices,
  secretsApp,
  type GithubAnswers,
} from "./secretsFixtures";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const answerOf = async (response: Response): Promise<SaveSecretAnswer> =>
  (await response.json()) as SaveSecretAnswer;

describe("the test before keeping the GitHub token", () => {
  it.each<[string, GithubAnswers, string]>([
    ["GitHub does not take it (vencida, mal copiada)", { repository: 401 }, "rejected"],
    ["it does not see the repository", { repository: 404 }, "noAccess"],
    ["the repository has its issues off", { hasIssues: false }, "noAccess"],
    ["it may read but not write the issues", { write: 403 }, "noAccess"],
    ["it is taken no longer when writing", { write: 401 }, "rejected"],
    ["GitHub fails (RNF-31)", { repository: 503 }, "unreachable"],
    ["it does not see the repository's labels", { labels: 403 }, "noAccess"],
    ["S3 SRV-3: GitHub does not say whether it may write (422)", { write: 422 }, "unproven"],
    ["S3 SRV-3: the repository has no label to try the write with", { labelNames: [] }, "unproven"],
    ["S3 SRV-5: GitHub limiting the requests (429)", { repository: 429 }, "unreachable"],
    ["S3 SRV-5: the limit when writing (429)", { write: 429 }, "unreachable"],
    [
      "S3 SRV-5: the limit as a 403 with none left",
      { repository: 403, headers: { "x-ratelimit-remaining": "0" } },
      "unreachable",
    ],
    [
      "S3 SRV-5: the limit as a 403 that says when to retry",
      { write: 403, headers: { "retry-after": "60" } },
      "unreachable",
    ],
    [
      "S3 SRV-5: a 403 that is no limit",
      { repository: 403, headers: { "x-ratelimit-remaining": "12" } },
      "noAccess",
    ],
  ])("ADR-0049 §3.5: %s: not kept, and it says why", async (_, answers, refusal) => {
    const app = await secretsApp();
    fakeGithub(answers);
    const answer = await answerOf(await saveToken(app));
    expect(answer).toEqual({ isSaved: false, refusal });
    expect([await savedToken(app), await secretNotices(app.db)]).toEqual([undefined, []]);
  });

  it("S3 SRV-3: an issue without a title is a 422 for a read-only token too, so it is no proof and is never sent", async () => {
    const app = await secretsApp();
    const fetcher = fakeGithub({ write: 403 });
    const untitled = await fetch("https://api.github.com/repos/someone/somewhere/issues", { method: "POST" });
    expect(untitled.status).toBe(422);
    expect(await answerOf(await saveToken(app))).toEqual({ isSaved: false, refusal: "noAccess" });
    expect(fetcher.mock.calls.slice(1).map(([, init]) => init?.method)).toEqual(["GET", "GET", "PATCH"]);
  });

  it("S3 SRV-3: the write is tried on a label with nothing to change, and nothing else is written", async () => {
    const app = await secretsApp();
    const fetcher = fakeGithub();
    expect(await answerOf(await saveToken(app))).toMatchObject({ isSaved: true });
    expect(fetcher.mock.calls.map(([url, init]) => [init?.method, url, init?.body])).toEqual([
      ["GET", "https://api.github.com/repos/someone/somewhere", undefined],
      ["GET", "https://api.github.com/repos/someone/somewhere/labels?per_page=1", undefined],
      ["PATCH", "https://api.github.com/repos/someone/somewhere/labels/good%20first%20issue", "{}"],
    ]);
  });

  it("ADR-0025 §4 (S3 SRV-2): a classic token is never kept, and GitHub is not even asked", async () => {
    const app = await secretsApp();
    const fetcher = fakeGithub();
    expect(await answerOf(await saveToken(app, "ghp_inventado1234"))).toEqual({
      isSaved: false,
      refusal: "wrongKind",
    });
    expect([fetcher.mock.calls.length, await savedToken(app), await secretNotices(app.db)]).toEqual([
      0,
      undefined,
      [],
    ]);
  });

  it("S3 SRV-6: one deadline of secretTestSeconds for the whole test, shared by its requests", async () => {
    const app = await secretsApp();
    const timeout = vi.spyOn(AbortSignal, "timeout");
    const fetcher = fakeGithub();
    await saveToken(app);
    expect(timeout.mock.calls).toEqual([[secretSettings.secretTestSeconds.initial * 1000]]);
    const deadline: unknown = timeout.mock.results[0]?.value;
    const signals = fetcher.mock.calls.map(([, init]) => init?.signal);
    expect(signals.map((signal) => signal === deadline)).toEqual([true, true, true]);
    timeout.mockRestore();
  });

  it("RNF-31: GitHub not answering within secretTestSeconds counts as unreachable", async () => {
    const app = await secretsApp();
    const down = vi.fn<typeof fetch>(async () => Promise.reject(new DOMException("late", "TimeoutError")));
    vi.stubGlobal("fetch", down);
    expect(await answerOf(await saveToken(app))).toEqual({ isSaved: false, refusal: "unreachable" });
    expect(down.mock.calls[0]?.[1]?.signal).toBeInstanceOf(AbortSignal);
  });

  it("RF-LP-02: without the requests' repository it asks for it first and GitHub is not reached", async () => {
    const app = await secretsApp();
    await app.db.deleteFrom("public_setting").execute();
    const fetcher = fakeGithub();
    expect(await answerOf(await saveToken(app))).toEqual({ isSaved: false, refusal: "needsRepo" });
    expect(fetcher).not.toHaveBeenCalled();
  });
});

describe("the audit of the secrets (RF-AU-05, RF-AU-10)", () => {
  it("RF-AU-05: loading and deleting name the key, never its value; a refusal is rejected with why", async () => {
    const app = await secretsApp();
    fakeGithub({ repository: 401 });
    await saveToken(app);
    fakeGithub();
    await saveToken(app);
    await deleteToken(app);
    const entries = await entriesOf(app.db);
    expect(entries.map((entry) => [phraseOf(entry), entry.outcome, entry.outcomeCode])).toEqual([
      ["Cargó la clave de GitHub de los pedidos de lectores", "rejected", "secret_rejected"],
      ["Cargó la clave de GitHub de los pedidos de lectores", "done", null],
      ["Borró la clave de GitHub de los pedidos de lectores", "done", null],
    ]);
    expect(JSON.stringify(entries)).not.toContain("github_pat_");
  });
});
