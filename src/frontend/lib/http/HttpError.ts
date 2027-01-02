// A failed request, typed by what the user sees (ADR-0028 §7; RF-GE-01 to RF-GE-04, RF-US-10): the screen
// could not load, an action could not be saved, the session expired, there is no connection, the server
// no longer accepts this version of the app, or the person chose not to confirm who acts (RF-US-29): nothing was
// done and nothing failed, so the screen only goes back to how it was.
export type HttpErrorKind =
  "loadFailed" | "saveFailed" | "sessionExpired" | "offline" | "oldVersion" | "cancelled";

export interface HttpErrorProps {
  kind: HttpErrorKind;
  // The HTTP status; 0 when the request never got an answer.
  status: number;
  // The server's `{ code, message }`, when it sent one.
  code: string | null;
  message: string;
  // It never left this device: there was no network when it was sent.
  isUnsent?: boolean;
  // RF-US-29: the step the confirmation has to be for, when the server asks for one of it only.
  step?: string | undefined;
}

export class HttpError extends Error {
  readonly kind: HttpErrorKind;
  readonly status: number;
  readonly code: string | null;
  readonly isUnsent: boolean;
  readonly step: string | undefined;

  constructor({ kind, status, code, message, isUnsent = false, step }: HttpErrorProps) {
    super(message);
    this.name = "HttpError";
    this.kind = kind;
    this.status = status;
    this.code = code;
    this.isUnsent = isUnsent;
    this.step = step;
  }
}
