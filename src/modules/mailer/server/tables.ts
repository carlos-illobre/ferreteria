// The module's table, as Kysely types (ADR-0062 §6, RF-CR-10), and the shape of its migrations: what was sent for, to whom, with what and how
// it ended. Never the text nor the attachment.
import type { Expression, Kysely } from "kysely";
import type { MailFailure, MailState } from "../shared/types";

export interface MailerTables {
  mail: {
    id: string;
    // The use's id, and the id of what was sent, if any (the host's: a receipt).
    use_id: string;
    target_id: string | null;
    to_address: string;
    subject: string;
    attachment_name: string | null;
    asked_by: string;
    asked_at: string;
    state: MailState;
    failure: MailFailure | null;
    ended_at: string | null;
  };
}

// The host's migrator passes how its engine ends a CREATE TABLE.
export interface MailerMigration {
  up: (db: Kysely<unknown>, tableEnd: Expression<unknown>) => Promise<void>;
}
