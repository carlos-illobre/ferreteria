// RF-CF-16 ADR-0049 §4: the public settings: the email Privacidad shows (RF-US-13), set in Administración, and the
// GitHub project the readers' requests go to (RF-LP-02), set in Claves de servicios next to its token (S3 SRV-2: it
// decides where the token's power goes), and the id of the business Gmail's own Google project, set there too (ADR-0062 §2),
// and the AI model that reads the photos (ADR-0034 §1). Each with the env setting it starts from, if any, its rule (empty is valid: not
// loaded) and the screen that writes it.
import type { GenericSchema } from "valibot";
import { mailClientIdSchema } from "../mail/schemas";
import { aiModelSchema, recipeModelSchema } from "../reading/aiChoiceSchemas";
import { contactEmailSchema, issuesRepoOrEmptySchema } from "./schemas";

export interface PublicSetting {
  env: string | null;
  schema: GenericSchema<string, string>;
  screen: "admin" | "secrets";
}

export const publicSettings = {
  contactEmail: { env: "CONTACT_EMAIL", schema: contactEmailSchema, screen: "admin" },
  issuesRepo: { env: "GITHUB_ISSUES_REPO", schema: issuesRepoOrEmptySchema, screen: "secrets" },
  photoAiModel: { env: null, schema: aiModelSchema, screen: "secrets" },
  // ADR-0067 §9: the AI model that writes the recipes of the suppliers' lists.
  recipeAiModel: { env: null, schema: recipeModelSchema, screen: "secrets" },
  gmailClientId: { env: null, schema: mailClientIdSchema, screen: "secrets" },
} as const satisfies Record<string, PublicSetting>;

export type PublicSettingId = keyof typeof publicSettings;

// The ones «Datos públicos» of Administración shows and saves.
export type AdminPublicId = {
  [K in PublicSettingId]: (typeof publicSettings)[K]["screen"] extends "admin" ? K : never;
}[PublicSettingId];

export const adminPublicIds = (Object.keys(publicSettings) as PublicSettingId[]).filter(
  (id): id is AdminPublicId => publicSettings[id].screen === "admin",
);
