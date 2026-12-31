// The contract of the secrets screen (RF-CF-16, ADR-0049 §3, ADR-0028 §3): what the client sends, checked by the
// server. Loading and replacing send the secret and its value; deleting sends only which one; the GitHub project of the
// requests (S3 SRV-2) goes as dueño/nombre, never empty; the AI model, with whether its account is free or paid. A value is visible
// characters without spaces (tokens and keys are), within its secret's maximum length (RNF-30).
import * as v from "valibot";
import { typedText } from "@modules/request-guard/shared/typedText";
import { issuesRepoSchema } from "../admin/schemas";
import { aiModelSchema, aiPlanSchema } from "../reading/aiChoiceSchemas";
import { secretCatalog, secretIds } from "./secretCatalog";

const longest = Math.max(...Object.values(secretCatalog).map(({ maxLength }) => maxLength));

const secret = v.picklist(secretIds);

export const saveSecretSchema = v.pipe(
  v.object({
    secret,
    value: v.pipe(v.string(), v.nonEmpty(), v.maxLength(longest), v.regex(/^[\x21-\x7e]+$/, typedText)),
  }),
  v.check(({ secret, value }) => value.length <= secretCatalog[secret].maxLength, typedText),
);

export const deleteSecretSchema = v.object({ secret });

export const saveIssuesRepoSchema = v.object({ repo: issuesRepoSchema });

export const saveAiModelSchema = v.object({ model: aiModelSchema, plan: aiPlanSchema });
