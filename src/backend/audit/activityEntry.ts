// One entry opened, as Actividad shows it (RF-AU-19, ADR-0050 §9): its line of the list and Quién, Qué (the changes
// and what the system changed), A quién o a qué, Cuándo (the server's instant and the device's, RF-AU-06), Dónde and
// Por qué; why it was not done when it was refused. null: no entry has that id.
import type { Kysely } from "kysely";
import { readEntry } from "@modules/audit/server/readEntry";
import { dayMonthYear } from "@modules/es-ar/shared/dayMonthYear";
import { weekdayName } from "@modules/es-ar/shared/weekdayName";
import type { ActivityEntry } from "@shared/audit/types";
import type { Database } from "@backend/db/schema";
import { businessDay } from "@backend/app/businessDay";
import { activityChanges } from "./activityChanges";
import { activityItems } from "./activityItems";
import { activitySummary } from "./activitySummary";
import { activityReasons, activityWhere } from "./activityWhy";
import { refusalText } from "./refusalText";

// «Viernes 11/12/2026, 09:58:12», on the shop's calendar and clock.
const seconds = new Intl.DateTimeFormat("en-GB", {
  timeZone: "America/Argentina/Buenos_Aires",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});
const instantText = (at: string): string => {
  const instant = new Date(at);
  const day = businessDay(instant);
  return `${weekdayName(day)} ${dayMonthYear(day)}, ${seconds.format(instant)}`;
};

export const activityEntry = async (
  db: Kysely<Database>,
  id: string,
  now: Date,
): Promise<ActivityEntry | null> => {
  const detail = await readEntry(db, id);
  if (detail === null) return null;
  const { group, where, reasons, changes, ...summary } = detail;
  const [item] = (await activityItems(db, [summary], now)) as [ActivityEntry];
  const refusal = refusalText(detail.outcome, detail.outcomeCode);
  return {
    ...item,
    ...(refusal === null ? {} : { refusal }),
    changes: activityChanges(changes, item.shown),
    summary: activitySummary(detail.counts),
    serverAt: instantText(detail.at),
    ...(where.deviceAt === null ? {} : { deviceAt: instantText(where.deviceAt) }),
    where: activityWhere(where, group),
    reasons: activityReasons(reasons),
  };
};
