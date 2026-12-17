// ADR-0025 §3–4: opens the issue on this repository with a fine-grained token limited to its Issues. The token and
// the repository («owner/name») come from the server's env (A7), never from the repository; fetch is passed in so the
// tests use an invented one.
import { ApiError } from "@backend/app/apiError";
import type { ParserIssue } from "./parserIssue";

export interface IssueTarget {
  token: string;
  repository: string;
  fetch: typeof fetch;
}

// Checked before anything else: without them, asking fails at once and the anomaly stays as it was.
export const issueTarget = (env: Record<string, string | undefined>, fetcher: typeof fetch): IssueTarget => {
  const token = env["GITHUB_ISSUES_TOKEN"];
  const repository = env["GITHUB_ISSUES_REPO"];
  if (!token || !repository)
    throw new ApiError(503, "parser_request_not_configured", "Asking for a parser is not configured.");
  return { token, repository, fetch: fetcher };
};

export const openIssue = async (issue: ParserIssue, target: IssueTarget): Promise<void> => {
  const response = await target.fetch(`https://api.github.com/repos/${target.repository}/issues`, {
    method: "POST",
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${target.token}`,
      "Content-Type": "application/json",
      "X-GitHub-Api-Version": "2022-11-28",
    },
    body: JSON.stringify(issue),
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new ApiError(502, "parser_request_failed", `GitHub answered ${response.status}.`);
};
