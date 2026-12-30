// ADR-0025 §3–4: this repository's issues, with a fine-grained token limited to them: open the one that asks for a
// new parser (RF-LP-02), see whether it was closed and comment on it (RF-LP-04). The token is the one loaded from the
// secrets screen and, without it, the server's env (ADR-0049 §3.6); the repository («owner/name») is the one of
// «Datos públicos» (ADR-0049 §4). fetch is passed in so the tests use an invented one.
import type { Kysely } from "kysely";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { Database } from "@backend/db/schema";
import type { Clock } from "./clock";
import { githubExpiry } from "./githubExpiry";
import { publicSetting } from "./publicSetting";
import { saveSecretExpiry } from "./secretExpiry";
import { readSecret, secretsDirOf } from "./secretFiles";

export interface IssueTarget {
  token: string;
  repository: string;
  fetch: typeof fetch;
  // RF-CF-27: told when the token expires, each time GitHub answers with it.
  heard?: (expiresAt: string) => Promise<void>;
}

export interface NewIssue {
  title: string;
  body: string;
}

export interface IssueSources {
  db: Kysely<Database>;
  filesDir: string;
  env: Record<string, string | undefined>;
  clock: Clock;
}

// Checked before anything else: without them, asking fails at once and the anomaly stays as it was.
export const issueTarget = async (
  { db, filesDir, env, clock }: IssueSources,
  fetcher: typeof fetch,
): Promise<IssueTarget> => {
  const inUse = () => readSecret(secretsDirOf(filesDir), "github-issues-token", env);
  const token = await inUse();
  const repository = await publicSetting(db, "issuesRepo");
  if (!token || !repository)
    throw new ApiError(503, "parser_request_not_configured", "Asking for a parser is not configured.");
  // Replaced while GitHub answered, the day is of a token no longer in use.
  const heard = async (expiresAt: string): Promise<void> => {
    if ((await inUse()) === token)
      await saveSecretExpiry(db, { id: "githubIssuesToken", expiresAt, now: clock() });
  };
  return { token, repository, fetch: fetcher, heard };
};

export interface GithubRequest {
  method: "GET" | "POST" | "PATCH";
  body?: unknown;
  // When to give up (S3 SRV-6: a test of several requests passes one deadline to all of them).
  signal: AbortSignal;
}

const headersOf = (token: string): Headers =>
  new Headers({
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
    "X-GitHub-Api-Version": "2022-11-28",
  });

// RF-CF-27: the day is a help: what was asked never fails for not keeping it.
const tellExpiry = async (target: IssueTarget, response: Response): Promise<void> => {
  const expiresAt = response.ok ? githubExpiry(response) : null;
  if (expiresAt) await target.heard?.(expiresAt).catch(() => undefined);
};

// One request to the repository's API (path after /repos/<owner>/<name>). It rejects when GitHub gives no answer in
// time or cannot be reached; any answer, also a refusal, comes back as it is. S3 SRV-12: the failure is its own,
// never the original one, which may carry the token (an invalid header value is quoted in its message).
export const githubRequest = async (
  target: IssueTarget,
  path: string,
  sent: GithubRequest,
): Promise<Response> => {
  const asked = async (): Promise<Response> =>
    target.fetch(`https://api.github.com/repos/${target.repository}${path}`, {
      method: sent.method,
      headers: headersOf(target.token),
      ...(sent.body === undefined ? {} : { body: JSON.stringify(sent.body) }),
      signal: sent.signal,
    });
  const response = await asked().catch(() => {
    throw new Error("GitHub could not be asked.");
  });
  await tellExpiry(target, response);
  return response;
};

// Nobody waits for it on a screen: an anomaly's request, or the start's look at the issues (inventario-de-numeros).
const githubAnswerSeconds = 30;

const call = async (target: IssueTarget, path: string, body?: unknown): Promise<unknown> => {
  const method = body === undefined ? "GET" : "POST";
  const response = await githubRequest(target, `/issues${path}`, {
    method,
    body,
    signal: AbortSignal.timeout(githubAnswerSeconds * 1000),
  }).catch(() => {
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
