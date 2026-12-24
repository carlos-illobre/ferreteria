// Whether one more of what an account keeps doing is written (S5 SRV-2): up to recordsPerCaseHour an hour of each case
// (a route and why) and recordsPerAccountHour of the account; the first of each case always, so filler hides nothing;
// and the one that goes past a limit too, which isCapped tells.
import type { ErrorLimits } from "./anomalySetup";
import type { ReportLimiter } from "./reportLimiter";

export interface FloodCase {
  userId: string;
  // What tells it apart among the account's.
  of: string;
  limiter: ReportLimiter;
  now: Date;
}

export const floodLimit = (
  { userId, of, limiter, now }: FloodCase,
  limits: Pick<ErrorLimits, "recordsPerCaseHour" | "recordsPerAccountHour">,
): { isWritten: boolean; isCapped: boolean } => {
  const ofCase = limiter.take(`${userId}|${of}`, now);
  const ofAccount = limiter.take(userId, now);
  const isCapped = ofCase === limits.recordsPerCaseHour + 1 || ofAccount === limits.recordsPerAccountHour + 1;
  const isUnder = ofCase <= limits.recordsPerCaseHour && ofAccount <= limits.recordsPerAccountHour;
  return { isWritten: ofCase === 1 || isCapped || isUnder, isCapped };
};
