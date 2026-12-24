// A screen-error report as the host's route receives it (ADR-0052 §5, RF-AN-05, RF-AN-07). Past the account's limit
// per hour it is not kept; bigger than the limit or outside screenErrorSchema, neither. Kept: one anomaly per signature
// that counts, without who sent it, with its texts through redactText again and the frames of the first one of each
// version, so another report never changes them (S5 SRV-7). An account's new signatures of a day past its limit, or
// everyone's past the application's, add to «Other screen errors», which keeps the last one. Going past any limit of
// the account opens «reportFlood» (one per account and day that counts, up to the writes an hour), so nobody uses up
// everyone's room without a trace (S5 SRV-4). It always answers { kept } and never throws: the screen never retries.
import type { Kysely } from "kysely";
import * as v from "valibot";
import { screenSignature } from "../shared/errorSignature";
import { genericKindIds, otherScreenErrorsKey, screenErrorData } from "../shared/genericKinds";
import { redactText } from "../shared/redactText";
import { screenErrorSchema, type ScreenErrorReport } from "../shared/screenErrorSchema";
import type { AnomalySetup } from "./anomalySetup";
import { errorKey } from "./errorKey";
import { openAnomaly } from "./openAnomaly";
import type { ReportLimiter } from "./reportLimiter";
import type { AnomalyTables } from "./tables";

export interface ScreenErrorArrival {
  report: unknown;
  // Never stored with the error.
  userId: string;
  // By the hour, and by the day (createReportLimiter(dayMs)).
  limiter: ReportLimiter;
  dayLimiter: ReportLimiter;
  now: Date;
}

type Db = Kysely<AnomalyTables>;

const accepted = (report: unknown, maxBytes: number): ScreenErrorReport | null => {
  if (new TextEncoder().encode(JSON.stringify(report) ?? "").length > maxBytes) return null;
  const parsed = v.safeParse(screenErrorSchema, report);
  if (!parsed.success) return null;
  const { name, message, frames } = parsed.output;
  return {
    ...parsed.output,
    name: redactText(name, 60),
    message: redactText(message, 300),
    frames: frames.map((frame) => ({
      ...frame,
      // A name of a file has no such numbers; its hash does have a few.
      file: frame.file.replace(/\d{7,}/g, "…"),
      fn: redactText(frame.fn, 80),
    })),
  };
};

const flood = async (db: Db, setup: AnomalySetup, arrival: ScreenErrorArrival): Promise<void> => {
  const { userId, limiter, now } = arrival;
  const kind = setup.kinds.get(genericKindIds.reportFlood);
  if (!kind || limiter.take(`flood:${userId}`, now) > setup.limits.recordsPerCaseHour) return;
  const key = `${userId}:${setup.dayOf(now)}`;
  await openAnomaly(db, setup, { kind, key, data: {}, subject: userId, originId: null, userId, now });
};

// Whether the day still takes a new signature, from anyone.
const hasRoom = async (db: Db, setup: AnomalySetup, now: Date): Promise<boolean> => {
  const { today } = await db
    .selectFrom("anomaly")
    .select((eb) => eb.fn.countAll<number | string>().as("today"))
    .where("type", "=", genericKindIds.screenError)
    .where("day", "=", setup.dayOf(now))
    .where("key", "not like", `${genericKindIds.screenError}:${otherScreenErrorsKey}:%`)
    .executeTakeFirstOrThrow();
  // PostgreSQL answers counts as text.
  return Number(today) < setup.limits.newScreenErrorsPerDay;
};

interface Placed {
  key: string;
  report: ScreenErrorReport;
}

// The report as its open anomaly keeps it: the first one of each version, or undefined without one open.
const openOf = async (db: Db, { key, report }: Placed): Promise<Placed | undefined> => {
  const open = await db
    .selectFrom("anomaly")
    .select("data")
    .where("open_key", "=", `${genericKindIds.screenError}:${key}`)
    .executeTakeFirst();
  if (!open) return undefined;
  const first = v.safeParse(screenErrorData, JSON.parse(String(open.data)));
  return { key, report: first.success && first.output.version === report.version ? first.output : report };
};

// Its own anomaly while it is open; a new one, while the account and the day still take new ones; otherwise, «Other
// screen errors».
const placeOf = async (
  db: Db,
  setup: AnomalySetup,
  arrival: ScreenErrorArrival & { report: ScreenErrorReport },
): Promise<Placed> => {
  const { report, userId, dayLimiter, now } = arrival;
  const own = { key: errorKey(screenSignature(report)), report };
  const open = await openOf(db, own);
  if (open) return open;
  const other = { key: otherScreenErrorsKey, report };
  if (dayLimiter.take(userId, now) > setup.limits.newScreenErrorsPerAccountDay) {
    await flood(db, setup, arrival);
    return other;
  }
  return (await hasRoom(db, setup, now)) ? own : other;
};

const keep = async (db: Db, setup: AnomalySetup, arrival: ScreenErrorArrival): Promise<boolean> => {
  if (arrival.limiter.take(arrival.userId, arrival.now) > setup.limits.reportsPerAccountHour) {
    await flood(db, setup, arrival);
    return false;
  }
  const kind = setup.kinds.get(genericKindIds.screenError);
  const accept = accepted(arrival.report, setup.limits.reportBytes);
  if (!kind || !accept) return false;
  const { key, report } = await placeOf(db, setup, { ...arrival, report: accept });
  const subject = key === otherScreenErrorsKey ? otherScreenErrorsKey : report.screen;
  const { now } = arrival;
  await openAnomaly(db, setup, { kind, key, data: report, subject, originId: null, userId: null, now });
  return true;
};

export const receiveScreenError = async (
  db: Db,
  setup: AnomalySetup,
  arrival: ScreenErrorArrival,
): Promise<{ kept: boolean }> => {
  try {
    return { kept: await keep(db, setup, arrival) };
  } catch {
    return { kept: false };
  }
};
