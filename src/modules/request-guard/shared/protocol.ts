// The contract between the server and any client of its API (ADR-0054 §1–2, ADR-0028 §6–7, ADR-0041 §3): the names
// of the two headers, the shape of every error and the codes the module answers. Plain TypeScript: screens load it.

// The contract version the client speaks, on every request (ADR-0041 §3).
export const apiVersionHeader = "X-Api-Version";
// A new UUID per action, the same one when the action is retried (ADR-0028 §6).
export const idempotencyKeyHeader = "Idempotency-Key";
// Whose action it is, as the page that did it knows (a mark the host gives and checks): one retried, or sent late, after
// another account came in on that browser is refused, not done in the other one's name (S11 NEW-13).
export const accountHeader = "X-Account";
// What a page says once its person left and nobody is known to be in: no account has this mark.
export const nobodysAccount = "nobody";

// Every refusal and failure answers this, with its HTTP status (ADR-0028 §7). A host may add fields of its own.
export interface ErrorBody {
  code: string;
  message: string;
  // 403 confirm_needed: what the confirmation has to be for, when only one of it will do (the host's).
  step?: string;
}

// The codes this module answers; their statuses are in the README.
export const guardCodes = {
  invalidBody: "invalid_body",
  invalidValue: "invalid_value",
  idempotencyKeyMissing: "idempotency_key_missing",
  idempotencyKeyInvalid: "idempotency_key_invalid",
  foreignOrigin: "foreign_origin",
  notFound: "not_found",
  idempotencyInProgress: "idempotency_in_progress",
  idempotencyUnanswered: "idempotency_unanswered",
  bodyTooLarge: "body_too_large",
  idempotencyKeyReused: "idempotency_key_reused",
  versionOutdated: "version_outdated",
  serverFailure: "server_failure",
} as const;
