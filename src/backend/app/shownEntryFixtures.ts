// Tests only (RF-AU-05, ADR-0050 §1.1): every entry the actions left, oldest first, as Actividad opens them
// (readEntry), each with its type's phrase, for the audit tests of each feature's routes.
import type { Kysely } from "kysely";
import { readEntry } from "@modules/audit/server/readEntry";
import type { AuditEntryDetail, AuditTypeDeclaration } from "@modules/audit/shared/types";
import type { Database } from "@backend/db/schema";
import { auditTypeCatalog } from "@shared/audit/auditTypeCatalog";

export type ShownEntry = AuditEntryDetail & { text: string };

const shown = async (db: Kysely<Database>, id: string): Promise<ShownEntry> => {
  const entry = (await readEntry(db, id)) as AuditEntryDetail;
  return { ...entry, text: (auditTypeCatalog.get(entry.type) as AuditTypeDeclaration).text(entry) };
};

export const shownEntries = async (db: Kysely<Database>): Promise<ShownEntry[]> => {
  const rows = await db.selectFrom("audit_entry").select("id").orderBy("seq").execute();
  return Promise.all(rows.map(({ id }) => shown(db, id)));
};
