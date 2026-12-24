// What the filters of Actividad offer (RF-AU-19): the shop's today the dates count from, everyone who acted, and
// whom or what the latest entries touched, once each, newest first (at most 200: «Hecho a» searches among them).
import type { Kysely } from "kysely";
import type { ActivityChoices } from "@shared/audit/types";
import type { Database } from "@backend/db/schema";
import { businessDay } from "@backend/app/businessDay";
import { activityPeople } from "./activityPeople";
import { activityTargetsMax } from "@shared/audit/activityTargetsMax";
import { shownTargets } from "./shownTargets";

const targetsMax = activityTargetsMax;

const latestTargets = async (db: Kysely<Database>) => {
  const rows = await db
    .selectFrom("audit_target")
    .innerJoin("audit_entry", "audit_entry.id", "audit_target.entry_id")
    .select(["audit_target.kind", "audit_target.target_id", "audit_target.name_then"])
    .orderBy("audit_entry.seq", "desc")
    .limit(targetsMax * 5)
    .execute();
  const seen = new Map<string, (typeof rows)[number]>();
  for (const row of rows)
    if (!seen.has(`${row.kind}:${row.target_id}`)) seen.set(`${row.kind}:${row.target_id}`, row);
  return [...seen.values()]
    .slice(0, targetsMax)
    .map(({ kind, target_id, name_then }) => ({ kind, id: target_id, name: name_then }));
};

export const activityChoices = async (db: Kysely<Database>, now: Date): Promise<ActivityChoices> => {
  const actors = await db.selectFrom("audit_entry").select("user_id").distinct().execute();
  const people = await activityPeople(
    db,
    actors.map(({ user_id }) => user_id),
  );
  const targets = await latestTargets(db);
  const show = await shownTargets(db, targets);
  return {
    today: businessDay(now),
    people: [...people.values()].sort((one, other) => one.name.localeCompare(other.name)),
    targets: targets.map(show),
  };
};
