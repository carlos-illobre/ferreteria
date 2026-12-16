// The one place that turns a failure into an answer (ADR-0028 §7, ADR-0046 §3): { code, message } with its
// status. Anything that is not an ApiError is a server failure (disk full, database locked): it is logged
// and answers 500 without details.
import type { Context } from "hono";
import { ApiError } from "./apiError";

export const answerError = (error: Error, c: Context): Response => {
  if (error instanceof ApiError) return c.json({ code: error.code, message: error.message }, error.status);
  console.error(error);
  return c.json({ code: "server_failure", message: "The server could not answer." }, 500);
};
