// Entries as the Actividad list shows them (RF-AU-19, RF-AU-04): each with who acted (name and email of today), its
// time and day head, and whom or what it touched in words (shownTargets). Reads once per page, not per entry.
import type { Kysely } from "kysely";
import type { AuditEntrySummary } from "@modules/audit/shared/types";
import type { ActivityItem } from "@shared/audit/types";
import type { Database } from "@backend/db/schema";
import { activityPeople, unknownPerson } from "./activityPeople";
import { dayHead } from "./dayHead";
import { shownTargets } from "./shownTargets";

export const activityItems = async (
  db: Kysely<Database>,
  entries: readonly AuditEntrySummary[],
  now: Date,
): Promise<ActivityItem[]> => {
  const people = await activityPeople(
    db,
    entries.map(({ userId }) => userId),
  );
  const show = await shownTargets(
    db,
    entries.flatMap(({ targets }) => targets),
  );
  return entries.map((entry) => ({
    ...entry,
    who: people.get(entry.userId) ?? unknownPerson(entry.userId),
    ...dayHead(entry.at, now),
    shown: entry.targets.map(show),
  }));
};
