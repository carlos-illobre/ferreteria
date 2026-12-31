// RNF-30: the accountCap of every route that reads a photo with AI (readPhoto), right after its permission.
import type { AccountCap } from "@backend/app/accountCap";
import { securityLimits } from "@shared/security/securityLimits";

export const photoReadings: AccountCap = { perHour: securityLimits.photoReadingsPerAccountHour };
