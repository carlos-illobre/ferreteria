// ADR-0049 §3.5: how each secret is tested before it is kept: a cheap request to its service with the value. The
// GitHub token waits for the repository of the requests (RF-LP-02), since it is tested against it. A new secret is
// one entry. The AI key waits for its model, which it is tried with (ADR-0034 §1).
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { publicSetting } from "@backend/app/publicSetting";
import type { SecretId } from "@shared/secrets/secretCatalog";
import type { SecretRefusal } from "@shared/secrets/types";
import type { IssueTarget } from "@backend/app/githubIssues";
import { aiChoice } from "@backend/reading/aiInUse";
import { testGeminiKey } from "./testGeminiKey";
import { testGithubToken } from "./testGithubToken";

// RF-CF-27: heard is told when the value expires, if its service says so.
export type SecretTest = (
  c: Context<AppEnv>,
  value: string,
  heard: NonNullable<IssueTarget["heard"]>,
) => Promise<SecretRefusal | null>;

export const secretTests: Record<SecretId, SecretTest> = {
  githubIssuesToken: async (c, token, heard) => {
    const repository = await publicSetting(c.var.db, "issuesRepo");
    return repository ? testGithubToken({ token, repository, fetch, heard }) : "needsRepo";
  },
  geminiKey: async (c, key) => {
    const choice = await aiChoice(c.var.db);
    return choice ? testGeminiKey({ key, model: choice.model }) : "needsModel";
  },
};
