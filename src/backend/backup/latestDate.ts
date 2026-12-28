// RNF-33: the latest instant a copy or a test may be dated and be of now or before: past it, the server's clock was ahead
// when it ran, and is back. clockToleranceMinutes over, so a small correction leaves the last one as it was.
import { securityLimits } from "@shared/security/securityLimits";

export const latestDate = (now: Date): string =>
  new Date(now.getTime() + securityLimits.clockToleranceMinutes * 60 * 1000).toISOString();
