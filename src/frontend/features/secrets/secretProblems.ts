// RF-GE-14 RF-CF-16: what keeps a key, the business Gmail's keys, the GitHub project or the AI model from being tried.
import { is } from "valibot";
import type { FormProblem } from "@modules/ui-kit/client/ui/FormCheck/formProblems";
import { issuesRepoSchema } from "@shared/admin/schemas";
import { mailClientIdSchema } from "@shared/mail/schemas";
import type { AiModelId } from "@shared/reading/aiModels";
import type { RecipeModelId } from "@shared/reading/recipeModels";

export const secretBoxes = {
  ...{ key: "secret-value", repo: "issues-repo", model: "ai-model" },
  ...{ clientId: "gmail-client-id", clientSecret: "gmail-client-secret" },
};

export const keyProblems = (key: string): FormProblem[] =>
  key.trim() ? [] : [{ id: secretBoxes.key, name: "la clave" }];

export const repoProblems = (typed: string, now: string | null): FormProblem[] => {
  const box = { id: secretBoxes.repo, name: "el proyecto" };
  const repo = typed.trim();
  if (repo === "") return [box];
  if (!is(issuesRepoSchema, repo))
    return [{ ...box, wrong: "Tiene que ser dueño/nombre, como ferreteria/pedidos" }];
  return repo === now ? [{ ...box, line: "Es el mismo que ya está." }] : [];
};

export const aiModelProblems = (
  model: AiModelId | RecipeModelId,
  now: { model: string } | null,
): FormProblem[] =>
  model === now?.model
    ? [{ id: secretBoxes.model, name: "el modelo", line: "Es el mismo que ya está." }]
    : [];

const clientIdProblems = (id: string): FormProblem[] => {
  const box = { id: secretBoxes.clientId, name: "el ID de cliente" };
  if (id.trim() === "") return [box];
  if (is(mailClientIdSchema, id)) return [];
  return [{ ...box, wrong: "Tiene que terminar en .apps.googleusercontent.com" }];
};

export const clientProblems = ({ id, secret }: { id: string; secret: string }): FormProblem[] => [
  ...clientIdProblems(id),
  ...(secret.trim() ? [] : [{ id: secretBoxes.clientSecret, name: "el secreto" }]),
];
