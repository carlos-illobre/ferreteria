// What the mail of a receipt says (RF-RS-38, RF-RS-68, RF-RS-71; ADR-0063): the month, the business, the employee, the link and until when it opens.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { businessDay } from "@backend/app/businessDay";
import { dayEnd } from "@backend/app/dayEnd";
import type { PayslipSheet } from "@modules/payslip/server/payslipSheet";
import { siteOrigin } from "@modules/signin/server/siteOrigin";
import type { PayslipMail } from "@shared/mail/mailUses";
import { securityLimits } from "@shared/security/securityLimits";

type Sheet = Pick<PayslipSheet, "business" | "employee">;
const paramsOf = (
  { month, sheet: { business, employee } }: { month: string; sheet: Sheet },
  { link, until }: Pick<PayslipMail, "link" | "until">,
): PayslipMail => ({
  ...{ month, link, until, employee: employee.name },
  business: business.tradeName ?? business.legalName,
});

// RF-RS-68: the last moment of the last day the mail says.
const expiryOf = (now: Date): Date =>
  dayEnd(businessDay(new Date(now.getTime() + securityLimits.receiptLinkDays * 24 * 60 * 60_000)));

// The address is the installation's: the app opens only with the domains the installer was given (knownHost, ADR-0068 §5), and Google's returns and the passkeys go by
// the same. The token goes after the «#»: no browser sends that to a server, so it is in no log nor Referer.
const linkOf = (c: Context<AppEnv>, token: string): string => `${siteOrigin(c).origin}/recibo#${token}`;

export const receiptMailParams = { paramsOf, expiryOf, linkOf };
