// A refusal of this module's checks, answered as { code, message } with its status (ADR-0028 §7). It stands in for
// the module's ApiError (server/apiError.ts, ADR-0054 §1) until that file exists; then it is replaced by it.
import type { ContentfulStatusCode } from "hono/utils/http-status";

export class GuardError extends Error {
  constructor(
    readonly status: ContentfulStatusCode,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}
