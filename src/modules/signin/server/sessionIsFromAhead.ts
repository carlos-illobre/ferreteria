// RF-US-05: whether a session has more time left than one ever lasts: it was opened while the server's clock was ahead,
// and the clock is back. clockToleranceMinutes over, so correcting it by a little signs nobody out.
import type { SigninEnv, SigninSetup } from "./signinSetup";
import type { SigninTables } from "./tables";

export const sessionIsFromAhead = <E extends SigninEnv>(
  { limits }: SigninSetup<E>,
  { device, expires_at }: Pick<SigninTables["session"], "device" | "expires_at">,
  now: Date,
): boolean => {
  const days = device === "phone" ? limits.phoneSessionDays : limits.computerSessionDays;
  const minutes = days * 24 * 60 + limits.clockToleranceMinutes;
  return Date.parse(expires_at) > now.getTime() + minutes * 60 * 1000;
};
