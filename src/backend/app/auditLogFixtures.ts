// Tests only (ADR-0050 §1.1, §9): every entry written, oldest first, as readEntry opens it, and the phrase the
// screen shows for one, from its type in Ferrebress's catalogue. Apart from the invented routes of
// auditRouteFixtures, so a feature's test reads its own entries without declaring those.
import type { Kysely } from "kysely";
import { readEntry } from "@modules/audit/server/readEntry";
import type { AuditEntryDetail, AuditEntrySummary } from "@modules/audit/shared/types";
import { auditTypeCatalog } from "@shared/audit/auditTypeCatalog";
import type { Database } from "@backend/db/schema";

export const entriesOf = async (db: Kysely<Database>): Promise<AuditEntryDetail[]> => {
  const rows = await db.selectFrom("audit_entry").select("id").orderBy("seq").execute();
  return Promise.all(rows.map(async ({ id }) => (await readEntry(db, id)) as AuditEntryDetail));
};

export const phraseOf = (entry: AuditEntrySummary): string | undefined =>
  auditTypeCatalog.get(entry.type)?.text(entry);
