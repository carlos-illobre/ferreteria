// RF-CF-16 ADR-0049 §4: the public settings of Administración: the email Privacidad shows (RF-US-13) and the GitHub
// project the readers' requests go to (RF-LP-02). Each with the env setting it starts from and its rule (empty is
// valid: not loaded).
import type { GenericSchema } from "valibot";
import { contactEmailSchema, issuesRepoOrEmptySchema } from "./schemas";

export interface PublicSetting {
  env: string;
  schema: GenericSchema<string, string>;
}

export const publicSettings = {
  contactEmail: { env: "CONTACT_EMAIL", schema: contactEmailSchema },
  issuesRepo: { env: "GITHUB_ISSUES_REPO", schema: issuesRepoOrEmptySchema },
} as const satisfies Record<string, PublicSetting>;

export type PublicSettingId = keyof typeof publicSettings;
