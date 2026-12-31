// RF-GE-05 (S11 NEW-20): what is known of an action that failed: the server refused it, so it was not done; the server
// broke, and undid what this try began, which says nothing of a try before; it never left this device; or nobody knows: it left, and no answer came back (the network fell, the proxy could not reach the server,
// or the first try is still running), so it may have been done.
import { guardCodes } from "@modules/request-guard/shared/protocol";
import { HttpError } from "./HttpError";

export type Reach = "refused" | "failed" | "unsent" | "unknown";

const isUnanswered = ({ status, code }: HttpError): boolean =>
  status === 0 || (status >= 502 && status <= 504) || code === guardCodes.idempotencyInProgress;

export const reachOf = (error: unknown): Reach => {
  if (!(error instanceof HttpError)) return "refused";
  if (error.isUnsent) return "unsent";
  if (isUnanswered(error)) return "unknown";
  return error.status >= 500 ? "failed" : "refused";
};
