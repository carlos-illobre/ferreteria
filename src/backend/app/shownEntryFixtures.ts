// Tests only (RF-AU-05, ADR-0050 §1.1): every entry the actions left, oldest first (entriesOf), each with its type's
// phrase (phraseOf) beside it, so a feature's audit test matches both at once.
import type { Kysely } from "kysely";
import type { AuditEntryDetail } from "@modules/audit/shared/types";
import type { Database } from "@backend/db/schema";
import { entriesOf, phraseOf } from "./auditLogFixtures";

export type ShownEntry = AuditEntryDetail & { text: string | undefined };

export const shownEntries = async (db: Kysely<Database>): Promise<ShownEntry[]> =>
  (await entriesOf(db)).map((entry) => ({ ...entry, text: phraseOf(entry) }));
