// RF-CF-29: how the model in use has been going: its attempts of the last 7 and 30 days, by how they ended and by hour of the
// day in Argentina, and what the people did with what was read. Only those of the same kind of account: a free one is cut
// where a paid one is not. null, no attempt in 30 days.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import type { AiFigures, AiHour, AiPeriod, ReadingFailure } from "@shared/reading/aiFigures";
import { shopTime } from "@shared/shopHours/shopTime";
import type { AiChoice } from "./aiInUse";

const DAY_MS = 86_400_000;

const attemptsSince = (db: Kysely<Database>, { model, plan }: AiChoice, since: string) =>
  db
    .selectFrom("ai_attempt")
    .select(["photo_key", "outcome", "is_automatic", "ended", "created_at"])
    .where("model", "=", model)
    .where("plan", "=", plan)
    .where("created_at", ">=", since)
    .execute();

type Row = Awaited<ReturnType<typeof attemptsSince>>[number];

const grouped = <K>(rows: Row[], keyOf: (row: Row) => K): Map<K, Row[]> => {
  const groups = new Map<K, Row[]>();
  for (const row of rows) groups.set(keyOf(row), [...(groups.get(keyOf(row)) ?? []), row]);
  return groups;
};

const isFailed = ({ outcome }: Row): boolean => outcome !== "read";

const failuresOf = (rows: Row[]): AiPeriod["failures"] =>
  [...grouped(rows.filter(isFailed), ({ outcome }) => outcome as ReadingFailure)]
    .map(([outcome, { length }]) => ({ outcome, count: length }))
    .sort((one, other) => other.count - one.count);

const periodOf = (rows: Row[]): AiPeriod => {
  const photos = [...grouped(rows, ({ photo_key }) => photo_key).values()];
  const byPerson = (tries: Row[]): number => tries.filter(({ is_automatic }) => !is_automatic).length;
  const corrected = rows.filter(({ ended }) => ended === "corrected").length;
  return {
    attempts: rows.length,
    failed: rows.filter(isFailed).length,
    failures: failuresOf(rows),
    photos: photos.length,
    unread: photos.filter((tries) => tries.every(isFailed)).length,
    retried: photos.filter((tries) => byPerson(tries) > 1).length,
    saved: rows.filter(({ ended }) => ended === "saved").length + corrected,
    corrected,
  };
};

const hoursOf = (rows: Row[]): AiHour[] => {
  const byHour = grouped(rows, ({ created_at }) =>
    Number(shopTime.clockOf(new Date(created_at)).slice(0, 2)),
  );
  const first = Math.min(...byHour.keys());
  return Array.from({ length: Math.max(...byHour.keys()) - first + 1 }, (_, at) => {
    const tries = byHour.get(first + at) ?? [];
    return { hour: first + at, attempts: tries.length, failed: tries.filter(isFailed).length };
  });
};

export const aiFiguresOf = async (
  db: Kysely<Database>,
  choice: AiChoice,
  now: Date,
): Promise<AiFigures | null> => {
  const daysAgo = (days: number): string => new Date(now.getTime() - days * DAY_MS).toISOString();
  const month = await attemptsSince(db, choice, daysAgo(30));
  if (month.length === 0) return null;
  const week = month.filter(({ created_at }) => created_at >= daysAgo(7));
  return { week: periodOf(week), month: periodOf(month), hours: hoursOf(month) };
};
