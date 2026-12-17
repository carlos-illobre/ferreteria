// GET /api/anomalies/anomalies (CU-03, RF-AN-01): every anomaly, open ones first and newest first, with what each
// shows to decide, who and when, and how it was reviewed or closed.
import type { Kysely } from "kysely";
import { businessDay } from "@backend/app/businessDay";
import { whenText } from "@backend/app/whenText";
import type { Database } from "@backend/db/schema";
import type { AnomaliesData, Anomaly } from "@shared/anomalies/types";
import { daysBetween } from "@shared/dates/daysBetween";
import { anomalyLooks } from "./anomalyLooks";
import { anomalyFacts, type FactsLookup } from "./anomalyFacts";
import { closedOn, reviewOf } from "./anomalyReview";

type Db = Kysely<Database>;

// Who opened it; a daily task opens it on its own (ADR-0037).
const SYSTEM = "Ferrebress";

const anomalyRows = (db: Db) =>
  db
    .selectFrom("anomaly")
    .leftJoin("authorized_user", "authorized_user.id", "anomaly.user_id")
    .selectAll("anomaly")
    .select("authorized_user.email")
    .orderBy("anomaly.created_at", "desc")
    .orderBy("anomaly.id", "desc")
    .execute();

type Row = Awaited<ReturnType<typeof anomalyRows>>[number] & { parsed: unknown };

const isOpen = (row: Row): boolean => !row.reviewed_at && !row.closed_at;

const anomalyOf = (row: Row, { now, lookup }: { now: Date; lookup: FactsLookup }): Anomaly => {
  const facts = {
    subject: row.subject,
    data: row.parsed,
    originId: row.origin_id,
    closedOn: closedOn(row.closed_at),
    ...lookup,
  };
  return {
    id: row.id,
    ...anomalyLooks[row.type](facts),
    when: whenText(new Date(row.created_at), now),
    daysAgo: daysBetween(row.day, businessDay(now)),
    who: row.email ?? SYSTEM,
    review: reviewOf(row, now),
  };
};

export const anomaliesScreen = async (db: Db, now: Date): Promise<AnomaliesData> => {
  const rows = (await anomalyRows(db)).map((row) => ({
    ...row,
    parsed: JSON.parse(row.data ?? "null") as unknown,
  }));
  const sorted = [...rows.filter(isOpen), ...rows.filter((row) => !isOpen(row))];
  const lookup = await anomalyFacts(
    db,
    rows.map(({ parsed }) => parsed),
  );
  return { anomalies: sorted.map((row) => anomalyOf(row, { now, lookup })) };
};
