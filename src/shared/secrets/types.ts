// The data of the secrets screen (RF-CF-16, ADR-0049 §3): what it shows of each secret, never its value nor a part of
// it, but the ending of a photo key (§3.1), and how loading one answers.
import type { InferOutput } from "valibot";
import type { PermissionNotice } from "../notices/types";
import type { SecretId } from "./secretCatalog";
import type { AiFigures } from "../reading/aiFigures";
import type { AiModelId } from "../reading/aiModels";
import type { RecipeModelId } from "../reading/recipeModels";
import type {
  deleteSecretSchema,
  saveAiModelSchema,
  saveIssuesRepoSchema,
  saveRecipeModelSchema,
  saveSecretSchema,
} from "./schemas";

// loaded: its file in data/secrets/, with when (ISO instant, «Cargada el <fecha>»); server: only in the server's env
// (§3.6, «Está en la configuración del servidor»); missing: neither.
export type SecretState = { state: "loaded"; loadedAt: string } | { state: "server" } | { state: "missing" };

// RF-CF-27: the instant it expires, as its service told it, and how near it is: soon and last, within the days of
// securityLimits.secretExpiryNoticeDays; past, it no longer works.
export interface SecretExpiry {
  at: string;
  stage: "far" | "soon" | "last" | "past";
}

// Without expiry: not known, or it does not expire. ending: the last characters of a loaded key of the photos, only in what the
// screen reads (GET), never in the answer of an action, which is kept for its retries.
export type SecretShown = {
  id: SecretId;
  name: string;
  expiry?: SecretExpiry;
  ending?: string;
} & SecretState;

// ADR-0034 §1: the model that reads the photos, and how it has been going
// (RF-CF-29: null, no attempt with it yet).
export interface AiChosen {
  model: AiModelId;
  figures: AiFigures | null;
}

// The screen: each secret of the catalogue, in its order; the GitHub project of the requests as it is, or null when not
// loaded (RF-LP-02, S3 SRV-2: the GitHub token is tested against it, so it goes first; not a secret, it shows); the AI
// model, or null when none is chosen; and the notices of the place «secrets».
export interface SecretsData {
  secrets: SecretShown[];
  issuesRepo: string | null;
  ai: AiChosen | null;
  // ADR-0067 §9: the model that writes the recipes of the suppliers' lists; null, none chosen.
  recipeModel: RecipeModelId | null;
  notices: PermissionNotice[];
}

// Why the test before saving refused a value (§3.5); nothing is saved. rejected: the service does not take it;
// wrongKind: it is of a kind the application never keeps (a classic GitHub token, not a fine-grained one: ADR-0025
// §4); noAccess: it is taken but lacks what the application needs (the issues of the repository); unproven: the
// test could not tell whether it has it (the repository has no label to try it with); unreachable: the
// service did not answer within secretTestSeconds; needsRepo: the GitHub one waits for the repository of the
// requests to be loaded first. Of an AI's key: notYet, the service does not
// know it, as it says of one just made for about a minute; noModel, it no longer offers the model; limited, it takes the
// key but its account is at its limit, so the model could not be tried.
export type SecretRefusal =
  | "rejected"
  | "wrongKind"
  | "noAccess"
  | "unproven"
  | "unreachable"
  | "needsRepo"
  | "notYet"
  | "noModel"
  | "limited";

// Loading or replacing a key, or changing the requests' project or the AI model: saved, with the screen as it is now (its notice on
// top), or refused with why.
export type SaveSecretAnswer =
  { isSaved: true; data: SecretsData } | { isSaved: false; refusal: SecretRefusal };

export type SaveSecret = InferOutput<typeof saveSecretSchema>;

export type DeleteSecret = InferOutput<typeof deleteSecretSchema>;

export type SaveIssuesRepo = InferOutput<typeof saveIssuesRepoSchema>;

export type SaveAiModel = InferOutput<typeof saveAiModelSchema>;

export type SaveRecipeModel = InferOutput<typeof saveRecipeModelSchema>;
