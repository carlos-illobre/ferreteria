// RF-SC-21 (ADR-0060 §3): the server says there is no session: what this device kept to open without it goes, so cutting the
// network does not bring that session back. What waits to be sent stays: only its own person can send it.
import { HttpError } from "@lib/http/HttpError";
import { offlineDevice } from "@domain/Offline/offlineDevice";

export const forgetEnded = (error: unknown): void => {
  if (error instanceof HttpError && error.kind === "sessionExpired") void offlineDevice.forget();
};
