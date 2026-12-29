// ADR-0049 §3.5, ADR-0025 §4: before keeping a GitHub token, it is tested against the repository of the requests
// («Datos públicos»). It must be a fine-grained token (S3 SRV-2: a classic one opens every repository of its
// account), read the repository, whose issues are on, and be let to write its issues. The write is tried by editing a
// label with nothing to change (labels go with the issues' permission): only GitHub doing it (200) proves the token
// may write (S3 SRV-3), and nothing changes. A refusal of what was sent (422) proves nothing: GitHub checks the body
// before the permission. Without a label, or with an answer that says neither yes nor no, it is «unproven». No answer
// within secretTestSeconds for the whole test (S3 SRV-6), GitHub failing or limiting the requests (S3 SRV-5) counts
// as unreachable (RNF-31).
import { githubRequest, type IssueTarget } from "@backend/app/githubIssues";
import { secretSettings } from "@shared/secrets/secretSettings";
import type { SecretRefusal } from "@shared/secrets/types";

const seconds = secretSettings.secretTestSeconds.initial;

// ADR-0025 §4: what GitHub starts every fine-grained token with.
const fineGrained = "github_pat_";

// S3 SRV-5: GitHub's rate limit (429, or 403 saying it), not the token's power.
const isLimited = ({ status, headers }: Response): boolean =>
  status === 429 ||
  (status === 403 && (headers.get("x-ratelimit-remaining") === "0" || headers.has("retry-after")));

// What an answer that is not the one expected means.
const refusalOf = (response: Response): SecretRefusal => {
  if (response.status === 401) return "rejected";
  return response.status >= 500 || isLimited(response) ? "unreachable" : "noAccess";
};

const readsRepository = async (target: IssueTarget, signal: AbortSignal): Promise<SecretRefusal | null> => {
  const response = await githubRequest(target, "", { method: "GET", signal });
  if (!response.ok) return refusalOf(response);
  const repository = (await response.json()) as { has_issues?: boolean };
  return repository.has_issues === true ? null : "noAccess";
};

const writesIssues = async (target: IssueTarget, signal: AbortSignal): Promise<SecretRefusal | null> => {
  const listed = await githubRequest(target, "/labels?per_page=1", { method: "GET", signal });
  if (!listed.ok) return refusalOf(listed);
  const [label] = (await listed.json()) as { name: string }[];
  if (!label) return "unproven";
  const path = `/labels/${encodeURIComponent(label.name)}`;
  const edited = await githubRequest(target, path, { method: "PATCH", body: {}, signal });
  if (edited.status === 200) return null;
  return edited.status === 422 ? "unproven" : refusalOf(edited);
};

export const testGithubToken = async (target: IssueTarget): Promise<SecretRefusal | null> => {
  if (!target.token.startsWith(fineGrained)) return "wrongKind";
  const signal = AbortSignal.timeout(seconds * 1000);
  try {
    return (await readsRepository(target, signal)) ?? (await writesIssues(target, signal));
  } catch {
    return "unreachable";
  }
};
