// RF-US-29: whether a session's confirmation, until that instant, lasts now: never longer than confirmationMinutes.
import type { SigninLimits } from "./signinSetup";
import { stillLasts } from "./stillLasts";

export const isConfirmedAt = (
  until: string | null,
  { confirmationMinutes }: SigninLimits,
  now: Date,
): until is string => until !== null && stillLasts(Date.parse(until), confirmationMinutes * 60 * 1000, now);
