// CU-01, RF-US-09: why a fingerprint did not go through: the user cancelled it (or let it time out); the server
// refused it or has nothing to unlock (Google again); too many attempts; no connection; anything else.
import { HttpError } from "@lib/http/HttpError";

export type FingerprintFailure = "cancelled" | "refused" | "limited" | "offline" | "failed";

const httpFailure = (error: HttpError): FingerprintFailure => {
  if (error.status === 429) return "limited";
  if (error.kind === "offline") return "offline";
  return error.status === 401 || error.status === 403 ? "refused" : "failed";
};

// The browser's answer when the user closes the fingerprint prompt or it times out.
const isCancelled = (error: unknown): boolean =>
  error instanceof Error && (error.name === "NotAllowedError" || error.name === "AbortError");

export const fingerprintFailure = (error: unknown): FingerprintFailure => {
  if (error instanceof HttpError) return httpFailure(error);
  return isCancelled(error) ? "cancelled" : "failed";
};
