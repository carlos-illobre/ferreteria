// ADR-0025 §3–4: this repository's issues, with a fine-grained token limited to them: open the one that asks for a
// new parser (RF-LP-02), see whether it was closed and comment on it (RF-LP-04). The token and the repository
// («owner/name») come from the server's env (A7), never from the repository; fetch is passed in so the tests use an
// invented one.
import { ApiError } from "@modules/request-guard/server/apiError";

export interface IssueTarget {
  token: string;
  repository: string;
  fetch: typeof fetch;
}

export interface NewIssue {
  title: string;
  body: string;
}

// Checked before anything else: without them, asking fails at once and the anomaly stays as it was.
export const issueTarget = (env: Record<string, string | undefined>, fetcher: typeof fetch): IssueTarget => {
  const token = env["GITHUB_ISSUES_TOKEN"];
  const repository = env["GITHUB_ISSUES_REPO"];
  if (!token || !repository)
    throw new ApiError(503, "parser_request_not_configured", "Asking for a parser is not configured.");
  return { token, repository, fetch: fetcher };
};

const call = async (target: IssueTarget, path: string, body?: unknown): Promise<unknown> => {
  const response = await target
    .fetch(`https://api.github.com/repos/${target.repository}/issues${path}`, {
      method: body === undefined ? "GET" : "POST",
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${target.token}`,
        "Content-Type": "application/json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      signal: AbortSignal.timeout(30_000),
    })
    .catch(() => {
      // No answer in time, or no way to reach it: GitHub is down for the server (RNF-31).
      throw new ApiError(502, "parser_request_failed", "GitHub did not answer.");
    });
  if (!response.ok) throw new ApiError(502, "parser_request_failed", `GitHub answered ${response.status}.`);
  return response.json();
};

export const githubIssues = {
  // Its number.
  open: async (issue: NewIssue, target: IssueTarget): Promise<number> =>
    ((await call(target, "", issue)) as { number: number }).number,
  isClosed: async (number: number, target: IssueTarget): Promise<boolean> =>
    ((await call(target, `/${number}`)) as { state: string }).state === "closed",
  comment: async (number: number, body: string, target: IssueTarget): Promise<void> => {
    await call(target, `/${number}/comments`, { body });
  },
};
