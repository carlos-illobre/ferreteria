// A refusal the client sees as { code, message } with its HTTP status (ADR-0028 §7). Anything else thrown is a
// failure of the server and answers 500 (answerError).
import type { ContentfulStatusCode } from "hono/utils/http-status";

export class ApiError extends Error {
  constructor(
    readonly status: ContentfulStatusCode,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}
