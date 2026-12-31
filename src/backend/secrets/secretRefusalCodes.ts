// RF-AU-10: why the activity says a key, or the requests' project it is tested against (S3 SRV-2), was refused.
import type { SecretRefusal } from "@shared/secrets/types";

export const secretRefusalCodes: Record<SecretRefusal, string> = {
  rejected: "secret_rejected",
  wrongKind: "secret_wrong_kind",
  noAccess: "secret_no_access",
  unproven: "secret_unproven",
  unreachable: "secret_unreachable",
  needsRepo: "secret_needs_repo",
  needsModel: "secret_needs_model",
  notYet: "secret_not_yet",
  noModel: "secret_no_model",
  limited: "secret_limited",
};
