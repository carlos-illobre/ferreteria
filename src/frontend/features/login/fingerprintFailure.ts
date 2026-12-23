// CU-01, RF-US-09: why a fingerprint did not go through: the user cancelled it (or let it time out); the server
// refused it or has nothing to unlock (Google again); too many attempts; no connection; anything else.
import { HttpError } from "@lib/http/HttpError";
import { isCeremonyCancelled } from "@modules/signin/client/passkeyCeremony";

export type FingerprintFailure = "cancelled" | "refused" | "limited" | "offline" | "failed";

const httpFailure = (error: HttpError): FingerprintFailure => {
  if (error.status === 429) return "limited";
  if (error.kind === "offline") return "offline";
  return error.status === 401 || error.status === 403 ? "refused" : "failed";
};

export const fingerprintFailure = (error: unknown): FingerprintFailure => {
  if (error instanceof HttpError) return httpFailure(error);
  return isCeremonyCancelled(error) ? "cancelled" : "failed";
};
