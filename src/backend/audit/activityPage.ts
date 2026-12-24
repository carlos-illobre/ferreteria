// A page of Actividad (RF-AU-19, ADR-0050 §9): the entries the filter asks for, newest first, 50 at a time, as the
// list shows them; hasMore while older ones remain (the screen asks them before the last one's seq).
import type { Kysely } from "kysely";
import { searchEntries } from "@modules/audit/server/searchEntries";
import type { AuditFilter } from "@modules/audit/shared/types";
import type { ActivityPage } from "@shared/audit/types";
import type { Database } from "@backend/db/schema";
import { activityItems } from "./activityItems";

export const activityPage = async (
  db: Kysely<Database>,
  filter: AuditFilter,
  now: Date,
): Promise<ActivityPage> => {
  const { entries, next } = await searchEntries(db, filter);
  return { items: await activityItems(db, entries, now), hasMore: next !== null };
};
