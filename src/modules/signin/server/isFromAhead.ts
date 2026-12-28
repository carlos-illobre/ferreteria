// RF-US-05, RF-US-09: whether a session, or its phone's unlocking (past the end of today: a computer is never locked), is
// of when the server's clock was ahead. The same tolerance as sessionIsFromAhead: a correction just after midnight
// locks no phone.
import { sessionIsFromAhead } from "./sessionIsFromAhead";
import type { SigninEnv, SigninSetup } from "./signinSetup";
import type { SigninTables } from "./tables";

type Kept = Pick<SigninTables["session"], "device" | "expires_at" | "unlocked_until">;

export const isFromAhead = <E extends SigninEnv>(setup: SigninSetup<E>, kept: Kept, now: Date): boolean => {
  if (sessionIsFromAhead(setup, kept, now)) return true;
  const corrected = new Date(now.getTime() + setup.limits.clockToleranceMinutes * 60 * 1000);
  return kept.device === "phone" && Date.parse(kept.unlocked_until) > setup.dayEndOf(corrected).getTime();
};
