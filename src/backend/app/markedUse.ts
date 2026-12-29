// RF-CR-12, ADR-0062 §4: a use as this installation sends it, or shows it. Anywhere but in production the mail says it is a test, in its subject and in its first line, so whoever gets it is not misled.
import type { MailUse } from "@modules/mailer/shared/types";
import type { AppMailUse } from "@shared/mail/mailUses";
import { mailAccount } from "./mailAccount";

export const markedUse = <P>(use: AppMailUse<P>): MailUse<P> =>
  mailAccount.isProduction()
    ? use
    : {
        ...use,
        subject: (params) => `[Prueba] ${use.subject(params)}`,
        text: (params) => `${use.testLine}\n\n${use.text(params)}`,
      };
