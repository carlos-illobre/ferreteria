// GET /api/anomalies/anomalies (CU-03, RF-AN-01): the anomalies the person sees (the anomalies module's list: open
// ones first and newest first), with what each shows to decide, who and when, how it was reviewed or closed and how this person reviews it.
import type { Kysely } from "kysely";
import { anomalySetup } from "@backend/app/anomalies";
import { businessDay } from "@backend/app/businessDay";
import { whenText } from "@backend/app/whenText";
import type { Database } from "@backend/db/schema";
import { listAnomalies } from "@modules/anomalies/server/listAnomalies";
import type { AnomalyRow, AnomalyViewer } from "@modules/anomalies/shared/types";
import type { AnomaliesData, Anomaly } from "@shared/anomalies/types";
import { daysBetween } from "@modules/es-ar/shared/daysBetween";
import { anomalyLooks, type ShownKind } from "./anomalyLooks";
import { anomalyFacts, type FactsLookup } from "./anomalyFacts";
import { closedOn, reviewOf } from "./anomalyReview";
import { onDay } from "./onDay";
import { reviewModeOf } from "./reviewModeOf";

type Db = Kysely<Database>;

// Who opened it; a daily task opens it on its own (ADR-0037).
const SYSTEM = "Ferrebress";
// A screen error keeps nobody (RF-AN-05).
const unnamed: Partial<Record<ShownKind, string>> = { screenError: "Alguien que entró" };

interface Shown {
  now: Date;
  lookup: FactsLookup;
  emails: Map<string, string>;
  viewer: AnomalyViewer;
}

const emailsOf = async (db: Db, rows: AnomalyRow[]): Promise<Map<string, string>> => {
  const ids = [...new Set(rows.flatMap(({ userId }) => (userId ? [userId] : [])))];
  if (!ids.length) return new Map();
  const users = await db
    .selectFrom("authorized_user")
    .select(["id", "email"])
    .where("id", "in", ids)
    .execute();
  return new Map(users.map(({ id, email }) => [id, email]));
};

// RF-AN-06: «12 veces · la última, hoy 10:05».
const repeatsOf = ({ occurrences, lastAt }: AnomalyRow, now: Date): Pick<Anomaly, "repeats"> =>
  occurrences > 1
    ? {
        repeats: {
          times: occurrences,
          last: whenText(new Date(lastAt), now).replace(",", "").toLowerCase(),
        },
      }
    : {};

const anomalyOf = (row: AnomalyRow, { now, lookup, emails, viewer }: Shown): Anomaly => {
  // The module lists only the catalog's kinds.
  const type = row.kind as ShownKind;
  const today = businessDay(now);
  const who = (row.userId && emails.get(row.userId)) ?? unnamed[type] ?? SYSTEM;
  const facts = {
    subject: row.subject,
    data: row.data,
    originId: row.originId,
    closedOn: closedOn(row.closedAt),
    who,
    times: row.occurrences,
    on: onDay(row.day, today),
  };
  return {
    id: row.id,
    ...anomalyLooks[type]({ ...facts, ...lookup, now }),
    when: whenText(new Date(row.createdAt), now),
    daysAgo: daysBetween(row.day, today),
    who,
    ...repeatsOf(row, now),
    review: reviewOf({ ...row, type }, now),
    ...reviewModeOf(row.kind, viewer),
  };
};

export const anomaliesScreen = async (
  db: Db,
  { now, viewer }: { now: Date; viewer: AnomalyViewer },
): Promise<AnomaliesData> => {
  const rows = await listAnomalies(db, anomalySetup, viewer);
  const lookup = await anomalyFacts(
    db,
    rows.map(({ data }) => data),
  );
  const emails = await emailsOf(db, rows);
  return { anomalies: rows.map((row) => anomalyOf(row, { now, lookup, emails, viewer })) };
};
