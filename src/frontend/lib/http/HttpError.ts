// A failed request, typed by what the user sees (ADR-0028 §7; RF-GE-01 to RF-GE-04, RF-US-10): the screen
// could not load, an action could not be saved, the session expired, there is no connection, or the server
// no longer accepts this version of the app.
export type HttpErrorKind = "loadFailed" | "saveFailed" | "sessionExpired" | "offline" | "oldVersion";

export interface HttpErrorProps {
  kind: HttpErrorKind;
  // The HTTP status; 0 when the request never got an answer.
  status: number;
  // The server's `{ code, message }`, when it sent one.
  code: string | null;
  message: string;
}

export class HttpError extends Error {
  readonly kind: HttpErrorKind;
  readonly status: number;
  readonly code: string | null;

  constructor({ kind, status, code, message }: HttpErrorProps) {
    super(message);
    this.name = "HttpError";
    this.kind = kind;
    this.status = status;
    this.code = code;
  }
}
