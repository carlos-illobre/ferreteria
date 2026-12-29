// At start (ADR-0062 §3): what a stop left on its way to Google is a mail nobody knows about.
import type { StartContext } from "@backend/app/featureModules";
import { mailerDb } from "@backend/app/sendAppMail";
import { settleMails } from "@modules/mailer/server/settleMails";

export const onStart = async ({ db, clock }: StartContext): Promise<void> => {
  await settleMails(mailerDb(db), { now: clock() });
};
