// GET /api/anomalies/anomalies (CU-03, RF-AN-01, S5 SRV-10): a page of the anomalies the person sees (the anomalies
// module's: open ones first and newest first), narrowed by chip, by day and with the reviewed ones or not, with what
// each shows to decide, who and when, how it was reviewed or closed and how this person reviews it; over the whole
// set, how many of each chip are open and how many the filters leave.
import type { Kysely } from "kysely";
import { anomalySetup } from "@backend/app/anomalies";
import { businessDay } from "@backend/app/businessDay";
import { whenText } from "@backend/app/whenText";
import type { Database } from "@backend/db/schema";
import { countOpenByKind } from "@modules/anomalies/server/countOpenByKind";
import { pageAnomalies, type AnomalyPageQuery } from "@modules/anomalies/server/pageAnomalies";
import { addDays } from "@modules/es-ar/shared/addDays";
import type { AnomalyRow, AnomalyViewer } from "@modules/anomalies/shared/types";
import { anomalyPage } from "@shared/anomalies/anomalyPage";
import type { AnomaliesData, AnomaliesQuery, Anomaly, AnomalyKind } from "@shared/anomalies/types";
import { daysBetween } from "@modules/es-ar/shared/daysBetween";
import { anomalyLooks, type ShownKind } from "./anomalyLooks";
import { anomalyCursor } from "./anomalyCursor";
import { anomalyFacts, type FactsLookup } from "./anomalyFacts";
import { chipOfKind } from "./chipOfKind";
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
    at: new Date(row.createdAt),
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

// A chip's kinds, or every one.
const kindsOf = (chip: AnomaliesQuery["kind"]): Pick<AnomalyPageQuery, "kinds"> =>
  !chip || chip === "all"
    ? {}
    : { kinds: [...chipOfKind].flatMap(([type, of]) => (of === chip ? [type] : [])) };

// From some days back, or every day.
const sinceOf = (since: AnomaliesQuery["since"], today: string): Pick<AnomalyPageQuery, "sinceDay"> =>
  !since || since === "all" ? {} : { sinceDay: addDays(today, -Number(since)) };

// The screen's filters as the module asks them: a chip's kinds, the first day and whether the reviewed ones go.
const pageQueryOf = (query: AnomaliesQuery, today: string): AnomalyPageQuery => ({
  ...kindsOf(query.kind),
  ...sinceOf(query.since, today),
  isDoneShown: query.done !== "0",
  ...(query.after ? { after: anomalyCursor.read(query.after) } : {}),
  limit: anomalyPage,
});

// How many are open under each chip (the module counts only the catalog's kinds, each with its look).
const openOf = (byKind: Record<string, number>): Partial<Record<AnomalyKind, number>> =>
  Object.entries(byKind).reduce<Partial<Record<AnomalyKind, number>>>((open, [type, count]) => {
    const chip = chipOfKind.get(type as ShownKind) as AnomalyKind;
    return { ...open, [chip]: (open[chip] ?? 0) + count };
  }, {});

export const anomaliesScreen = async (
  db: Db,
  { now, viewer, query }: { now: Date; viewer: AnomalyViewer; query: AnomaliesQuery },
): Promise<AnomaliesData> => {
  const page = await pageAnomalies(db, anomalySetup, { ...pageQueryOf(query, businessDay(now)), viewer });
  const lookup = await anomalyFacts(
    db,
    page.rows.map(({ data }) => data),
  );
  const emails = await emailsOf(db, page.rows);
  return {
    anomalies: page.rows.map((row) => anomalyOf(row, { now, lookup, emails, viewer })),
    open: openOf(await countOpenByKind(db, anomalySetup, viewer)),
    total: page.total,
    ...(page.next ? { next: anomalyCursor.write(page.next) } : {}),
  };
};
