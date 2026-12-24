// ADR-0049 §3.5, ADR-0025 §4: before keeping a GitHub token, it is tested against the repository of the requests
// («Datos públicos»): it must read the repository, whose issues are on, and be let to write its issues. The write is
// tried with an issue without a title, which GitHub refuses as invalid (422) only once the token may write: nothing
// is created. Anything else says why it does not pass; no answer within secretTestSeconds, or GitHub failing,
// counts as unreachable (RNF-31).
import { githubRequest, type IssueTarget } from "@backend/app/githubIssues";
import { secretSettings } from "@shared/secrets/secretSettings";
import type { SecretRefusal } from "@shared/secrets/types";

const seconds = secretSettings.secretTestSeconds.initial;

// What an answer that is not the one expected means.
const refusalOf = (status: number): SecretRefusal =>
  status === 401 ? "rejected" : status >= 500 ? "unreachable" : "noAccess";

const readsRepository = async (target: IssueTarget): Promise<SecretRefusal | null> => {
  const response = await githubRequest(target, "", { method: "GET", seconds });
  if (!response.ok) return refusalOf(response.status);
  const repository = (await response.json()) as { has_issues?: boolean };
  return repository.has_issues === true ? null : "noAccess";
};

const writesIssues = async (target: IssueTarget): Promise<SecretRefusal | null> => {
  const response = await githubRequest(target, "/issues", { method: "POST", body: {}, seconds });
  return response.status === 422 ? null : refusalOf(response.status);
};

export const testGithubToken = async (target: IssueTarget): Promise<SecretRefusal | null> => {
  try {
    return (await readsRepository(target)) ?? (await writesIssues(target));
  } catch {
    return "unreachable";
  }
};
