// ADR-0025 §3–4, ADR-0049 §3.6 and §4: the issues are reached with the token of the secrets screen (or, without it,
// the server's env) and the repository of «Datos públicos», with an invented fetch.
import { describe, expect, it, vi } from "vitest";
import { ApiError } from "@modules/request-guard/server/apiError";
import { githubIssues, githubRequest, issueTarget, type IssueTarget } from "./githubIssues";
import { saveIssuesRepo } from "./issuesRepoFixtures";
import { secretsDirOf, writeSecret } from "./secretFiles";
import { testApp } from "./testApp";

const issue = { title: "Lector nuevo: lista.xlsx", body: "Muestra" };
const answering = (body: unknown, status = 200) =>
  vi.fn<typeof fetch>(async () => new Response(JSON.stringify(body), { status }));
const targetWith = (fetcher: typeof fetch): IssueTarget => ({
  token: "made-up-token",
  repository: "someone/somewhere",
  fetch: fetcher,
});

describe("the repository's issues (ADR-0025 §4)", () => {
  it("RF-LP-02: an issue is posted to the repository's issues with the token, and its number comes back", async () => {
    const fetcher = answering({ number: 12 }, 201);
    expect(await githubIssues.open(issue, targetWith(fetcher))).toBe(12);
    const [url, init] = fetcher.mock.calls[0] ?? [];
    expect(url).toBe("https://api.github.com/repos/someone/somewhere/issues");
    expect(init).toMatchObject({ method: "POST", body: JSON.stringify(issue) });
    expect(new Headers(init?.headers).get("Authorization")).toBe("Bearer made-up-token");
  });

  it("RF-LP-04: whether an issue was closed is read from it", async () => {
    const closed = answering({ state: "closed" });
    expect(await githubIssues.isClosed(12, targetWith(closed))).toBe(true);
    expect(closed.mock.calls[0]?.[0]).toBe("https://api.github.com/repos/someone/somewhere/issues/12");
    expect(closed.mock.calls[0]?.[1]).toMatchObject({ method: "GET" });
    expect(await githubIssues.isClosed(12, targetWith(answering({ state: "open" })))).toBe(false);
  });

  it("RF-LP-04: a comment is posted to the issue", async () => {
    const fetcher = answering({}, 201);
    await githubIssues.comment(12, "No la reconoce", targetWith(fetcher));
    const [url, init] = fetcher.mock.calls[0] ?? [];
    expect(url).toBe("https://api.github.com/repos/someone/somewhere/issues/12/comments");
    expect(init).toMatchObject({ method: "POST", body: JSON.stringify({ body: "No la reconoce" }) });
  });

  it("RF-GE-02: GitHub refusing it answers 502", async () => {
    await expect(githubIssues.open(issue, targetWith(answering({}, 401)))).rejects.toMatchObject({
      status: 502,
      code: "parser_request_failed",
    });
  });

  it("RNF-31: GitHub not answering (no connection, too slow) answers 502 too", async () => {
    const down = vi.fn<typeof fetch>(async () => Promise.reject(new TypeError("fetch failed")));
    await expect(githubIssues.open(issue, targetWith(down))).rejects.toMatchObject({
      status: 502,
      code: "parser_request_failed",
    });
  });
});

describe("the token never in an error (S3 SRV-12, ADR-0049 §3.1)", () => {
  it("S3 SRV-12: a token no header can carry fails with GitHub's own error, never with the token in it", async () => {
    const target = { ...targetWith(fetch), token: "made-up-secret\u0000x" };
    const failed = await githubRequest(target, "", {
      method: "GET",
      signal: AbortSignal.timeout(1000),
    }).catch((error: unknown) => error);
    expect(failed).toEqual(new Error("GitHub could not be asked."));
    expect(JSON.stringify(failed) + String((failed as Error).cause)).not.toContain("made-up-secret");
  });
});

const clock = (): Date => new Date("2026-12-16T15:00:00.000Z");

describe("where the token and the repository come from (ADR-0049 §3.6, §4)", () => {
  const env = { GITHUB_ISSUES_TOKEN: "made-up-env-token" };

  it("ADR-0049 §3.6: the token loaded from the screen rules over env; the repository is the one saved", async () => {
    const { db, filesDir } = await testApp();
    await saveIssuesRepo(db, "otra-cuenta/pedidos");
    await writeSecret(secretsDirOf(filesDir), "github-issues-token", "made-up-file-token");
    const target = await issueTarget({ db, filesDir, clock, env }, fetch);
    expect([target.token, target.repository]).toEqual(["made-up-file-token", "otra-cuenta/pedidos"]);
  });

  it("ADR-0049 §3.6: with no token loaded from the screen, env's still works", async () => {
    const { db, filesDir } = await testApp();
    await saveIssuesRepo(db);
    expect((await issueTarget({ db, filesDir, clock, env }, fetch)).token).toBe("made-up-env-token");
  });

  it.each([
    ["without the token", {}, true],
    ["without the repository", env, false],
  ])("RF-AN-02: %s it is not configured (503)", async (_, given, hasRepo) => {
    const { db, filesDir } = await testApp();
    if (hasRepo) await saveIssuesRepo(db);
    await expect(issueTarget({ db, filesDir, clock, env: given }, fetch)).rejects.toThrow(
      new ApiError(503, "parser_request_not_configured", "Asking for a parser is not configured."),
    );
  });
});
