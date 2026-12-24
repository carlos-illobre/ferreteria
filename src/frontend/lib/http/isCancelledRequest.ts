// RF-US-29: a request the person chose not to confirm (who acts): nothing was done and nothing failed. The app gives it
// to the kit's notices at start (toastSettings.isCancelled, ADR-0055 §2).
import { HttpError } from "./HttpError";

export const isCancelledRequest = (error: unknown): boolean =>
  error instanceof HttpError && error.kind === "cancelled";
