// ADR-0049 §3.5, ADR-0025 §4 (plan T3): a GitHub token that does not pass its test is not kept and the answer says
// why: GitHub does not take it, it cannot reach the repository's issues, the repository is not loaded yet, or GitHub
// does not answer (RNF-31). Each refusal goes to the audit, rejected with why (RF-AU-10). GitHub is an invented fetch.
import { afterEach, describe, expect, it, vi } from "vitest";
import { entriesOf, phraseOf } from "@backend/app/auditLogFixtures";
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
  ])("ADR-0049 §3.5: %s: not kept, and it says why", async (_, answers, refusal) => {
    const app = await secretsApp();
    fakeGithub(answers);
    const answer = await answerOf(await saveToken(app));
    expect(answer).toEqual({ isSaved: false, refusal });
    expect([await savedToken(app), await secretNotices(app.db)]).toEqual([undefined, []]);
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
