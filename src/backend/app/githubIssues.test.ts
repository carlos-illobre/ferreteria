// ADR-0025 §3–4: the issues are reached with the token and the repository of the server's env, with an invented
// fetch.
import { describe, expect, it, vi } from "vitest";
import { ApiError } from "@modules/request-guard/server/apiError";
import { githubIssues, issueTarget } from "./githubIssues";

const env = { GITHUB_ISSUES_TOKEN: "made-up-token", GITHUB_ISSUES_REPO: "someone/somewhere" };
const issue = { title: "Lector nuevo: lista.xlsx", body: "Muestra" };
const answering = (body: unknown, status = 200) =>
  vi.fn<typeof fetch>(async () => new Response(JSON.stringify(body), { status }));

describe("the repository's issues (ADR-0025 §4)", () => {
  it("RF-LP-02: an issue is posted to the repository's issues with the token, and its number comes back", async () => {
    const fetcher = answering({ number: 12 }, 201);
    expect(await githubIssues.open(issue, issueTarget(env, fetcher))).toBe(12);
    const [url, init] = fetcher.mock.calls[0] ?? [];
    expect(url).toBe("https://api.github.com/repos/someone/somewhere/issues");
    expect(init).toMatchObject({ method: "POST", body: JSON.stringify(issue) });
    expect(new Headers(init?.headers).get("Authorization")).toBe("Bearer made-up-token");
  });

  it("RF-LP-04: whether an issue was closed is read from it", async () => {
    const closed = answering({ state: "closed" });
    expect(await githubIssues.isClosed(12, issueTarget(env, closed))).toBe(true);
    expect(closed.mock.calls[0]?.[0]).toBe("https://api.github.com/repos/someone/somewhere/issues/12");
    expect(closed.mock.calls[0]?.[1]).toMatchObject({ method: "GET" });
    expect(await githubIssues.isClosed(12, issueTarget(env, answering({ state: "open" })))).toBe(false);
  });

  it("RF-LP-04: a comment is posted to the issue", async () => {
    const fetcher = answering({}, 201);
    await githubIssues.comment(12, "No la reconoce", issueTarget(env, fetcher));
    const [url, init] = fetcher.mock.calls[0] ?? [];
    expect(url).toBe("https://api.github.com/repos/someone/somewhere/issues/12/comments");
    expect(init).toMatchObject({ method: "POST", body: JSON.stringify({ body: "No la reconoce" }) });
  });

  it.each([{}, { GITHUB_ISSUES_TOKEN: "made-up-token" }, { GITHUB_ISSUES_REPO: "someone/somewhere" }])(
    "RF-AN-02: without the token or the repository it is not configured (503)",
    (partial) => {
      expect(() => issueTarget(partial, fetch)).toThrow(
        new ApiError(503, "parser_request_not_configured", "Asking for a parser is not configured."),
      );
    },
  );

  it("RF-GE-02: GitHub refusing it answers 502", async () => {
    await expect(githubIssues.open(issue, issueTarget(env, answering({}, 401)))).rejects.toMatchObject({
      status: 502,
      code: "parser_request_failed",
    });
  });

  it("RNF-31: GitHub not answering (no connection, too slow) answers 502 too", async () => {
    const down = vi.fn<typeof fetch>(async () => Promise.reject(new TypeError("fetch failed")));
    await expect(githubIssues.open(issue, issueTarget(env, down))).rejects.toMatchObject({
      status: 502,
      code: "parser_request_failed",
    });
  });
});
