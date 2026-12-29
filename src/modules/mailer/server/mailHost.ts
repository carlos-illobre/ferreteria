// What the host gives the module (ADR-0062 §1): its database, Google, its clock, its ids and its numbers. The module reads no env.
import type { Kysely } from "kysely";
import type { MailerTables } from "./tables";

export interface MailHost {
  db: Kysely<MailerTables>;
  // How to reach Google; the tests give an invented one.
  fetch: typeof fetch;
  clock: () => Date;
  newId: (now: Date) => string;
  // When the day of `now` began, for the cap of the day.
  dayStart: (now: Date) => Date;
  limits: { mailsPerDay: number; seconds: number; attachmentBytes: number };
}

// The mailbox mails go out from, and the keys of its Google project.
export interface MailAccount {
  address: string;
  refreshToken: string;
  client: { id: string; secret: string };
}
