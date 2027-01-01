// RF-GE-05 (S11 NEW-20): what is known of an action that failed: the server refused it, so it was not done; this try did nothing,
// which says nothing of a try before it (the server broke and undid it, or refused it before looking at its key); it never
// left this device; or nobody knows: it left, and no whole answer came back (the network fell, the proxy could not reach the
// server, the first try is still running or its process died), so it may have been done.
import { guardCodes } from "@modules/request-guard/shared/protocol";
import { HttpError } from "./HttpError";

export type Reach = "refused" | "failed" | "unsent" | "unknown";

const withoutAnswer = new Set<string | null>([
  ...[guardCodes.idempotencyInProgress, guardCodes.idempotencyUnanswered],
]);
const isUnanswered = ({ status, code }: HttpError): boolean =>
  status === 0 || (status >= 502 && status <= 504) || withoutAnswer.has(code);

// Refused before the Idempotency-Key is looked at (backend/app/server.ts): the size, the version, the origin, the session and
// whose action it is (sameAccount). A try before may be done and kept under that key.
const beforeKey = new Set<string | null>([
  ...[guardCodes.bodyTooLarge, guardCodes.versionOutdated, guardCodes.foreignOrigin, "account_changed"],
]);
const didNothing = ({ status, code }: HttpError): boolean =>
  status >= 500 || status === 401 || beforeKey.has(code);

export const reachOf = (error: unknown): Reach => {
  if (!(error instanceof HttpError)) return "refused";
  if (error.isUnsent) return "unsent";
  if (isUnanswered(error)) return "unknown";
  return didNothing(error) ? "failed" : "refused";
};
