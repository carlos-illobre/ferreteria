// ADR-0062 §3: a mail left on its way by a stop, or whose end could not be written, is one nobody knows about: at start, every one; later, those older than
// any send lasts.
import type { Kysely } from "kysely";
import type { MailerTables } from "./tables";

export const settleMails = async (
  db: Kysely<MailerTables>,
  { now, before }: { now: Date; before?: Date },
): Promise<void> => {
  const left = db
    .updateTable("mail")
    .set({ state: "unknown", ended_at: now.toISOString() })
    .where("state", "=", "sending");
  await (before ? left.where("asked_at", "<", before.toISOString()) : left).execute();
};
