// ADR-0049 §3.5: how each secret is tested before it is kept: a cheap request to its service with the value. The
// GitHub token waits for the repository of the requests (RF-LP-02), since it is tested against it. A new secret is
// one entry. An AI's key is tried with the model chosen or, chosen another provider's, with the first of its own
// (ADR-0034 §1).
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { publicSetting } from "@backend/app/publicSetting";
import type { SecretId } from "@shared/secrets/secretCatalog";
import type { SecretRefusal } from "@shared/secrets/types";
import type { IssueTarget } from "@backend/app/githubIssues";
import { aiChoice } from "@backend/reading/aiInUse";
import { aiAdapters } from "@backend/reading/aiAdapters";
import { aiModelIds, aiModels, type AiModelId } from "@shared/reading/aiModels";
import type { AiProviderId } from "@shared/reading/aiProviders";
import { recipeModel } from "@backend/reading/writerInUse";
import { recipeModelIds, recipeModels, type RecipeModelId } from "@shared/reading/recipeModels";
import { testGithubToken } from "./testGithubToken";

// RF-CF-27: heard is told when the value expires, if its service says so.
export type SecretTest = (
  c: Context<AppEnv>,
  value: string,
  heard: NonNullable<IssueTarget["heard"]>,
) => Promise<SecretRefusal | null>;

const aiKeyTest =
  (provider: AiProviderId): SecretTest =>
  async (c, key) => {
    const own = aiModelIds.filter((id) => aiModels[id].provider === provider);
    const chosen = (await aiChoice(c.var.db))?.model;
    const model = own.find((id) => id === chosen) ?? (own[0] as AiModelId);
    return aiAdapters[provider].testKey({ key, model, thinking: aiModels[model].thinking });
  };

// ADR-0067 §9: the same of the recipes' own model.
const recipeKeyTest =
  (provider: AiProviderId): SecretTest =>
  async (c, key) => {
    const own = recipeModelIds.filter((id) => recipeModels[id].provider === provider);
    const chosen = await recipeModel(c.var.db);
    const model = own.find((id) => id === chosen) ?? (own[0] as RecipeModelId);
    return aiAdapters[provider].testKey({ key, model, thinking: recipeModels[model].thinking });
  };

export const secretTests: Record<SecretId, SecretTest> = {
  githubIssuesToken: async (c, token, heard) => {
    const repository = await publicSetting(c.var.db, "issuesRepo");
    return repository ? testGithubToken({ token, repository, fetch, heard }) : "needsRepo";
  },
  photoGeminiKey: aiKeyTest("google"),
  photoClaudeKey: aiKeyTest("anthropic"),
  recipeGeminiKey: recipeKeyTest("google"),
  recipeClaudeKey: recipeKeyTest("anthropic"),
};
