// RF-GE-14 RF-CF-16: what keeps a key, the business Gmail's keys, the GitHub project or the AI model from being tried.
import { is } from "valibot";
import type { FormProblem } from "@modules/ui-kit/client/ui/FormCheck/formProblems";
import { issuesRepoSchema } from "@shared/admin/schemas";
import { mailClientIdSchema } from "@shared/mail/schemas";
import type { AiModelId } from "@shared/reading/aiModels";
import type { AiPlan } from "@shared/reading/types";
import type { AiChosen } from "@shared/secrets/types";

export const secretBoxes = {
  ...{ key: "secret-value", repo: "issues-repo", model: "ai-model", plan: "ai-plan" },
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

// ADR-0034 §7: the kind of account is never supposed.
export const aiModelProblems = (
  typed: { model: AiModelId; plan: AiPlan | "" },
  now: AiChosen | null,
): FormProblem[] => {
  const box = { id: secretBoxes.plan, name: "elegir si la cuenta es gratis o paga" };
  if (typed.plan === "") return [box];
  const isSame = typed.model === now?.model && typed.plan === now.plan;
  return isSame ? [{ ...box, id: secretBoxes.model, line: "Es lo mismo que ya está." }] : [];
};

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
