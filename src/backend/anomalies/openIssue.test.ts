// ADR-0025 §3–4: the issue is opened with the token and the repository of the server's env, with an invented fetch.
import { describe, expect, it, vi } from "vitest";
import { ApiError } from "@backend/app/apiError";
import { issueTarget, openIssue } from "./openIssue";

const env = { GITHUB_ISSUES_TOKEN: "made-up-token", GITHUB_ISSUES_REPO: "someone/somewhere" };
const issue = { title: "Lector nuevo: lista.xlsx", body: "Muestra" };

describe("opening the issue (ADR-0025 §4)", () => {
  it("ADR-0025 §4: it posts to the repository's issues with the token", async () => {
    const fetcher = vi.fn<typeof fetch>(async () => new Response("{}", { status: 201 }));
    await openIssue(issue, issueTarget(env, fetcher));
    const [url, init] = fetcher.mock.calls[0] ?? [];
    expect(url).toBe("https://api.github.com/repos/someone/somewhere/issues");
    expect(init).toMatchObject({ method: "POST", body: JSON.stringify(issue) });
    expect(new Headers(init?.headers).get("Authorization")).toBe("Bearer made-up-token");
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
    const fetcher = vi.fn<typeof fetch>(async () => new Response("{}", { status: 401 }));
    await expect(openIssue(issue, issueTarget(env, fetcher))).rejects.toMatchObject({
      status: 502,
      code: "parser_request_failed",
    });
  });
});
