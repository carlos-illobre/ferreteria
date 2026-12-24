// A screen-error report as the host's route receives it (ADR-0052 §5, RF-AN-05, RF-AN-07). Past the session's limit
// per hour it is not kept and the account opens «reportFlood» (one per account and day that counts, up to the limit of writes an hour); bigger than the
// limit or outside screenErrorSchema, it is not kept either. Kept: one anomaly per signature that counts, without who
// sent it, with its texts through redactText again; past the new signatures of the day, it adds to «Other screen
// errors». It always answers { kept } and never throws: the screen never retries.
import type { Kysely } from "kysely";
import * as v from "valibot";
import { screenSignature } from "../shared/errorSignature";
import { genericKindIds, otherScreenErrorsKey } from "../shared/genericKinds";
import { redactText } from "../shared/redactText";
import { screenErrorSchema, type ScreenErrorReport } from "../shared/screenErrorSchema";
import type { AnomalySetup } from "./anomalySetup";
import { errorKey } from "./errorKey";
import { openAnomaly } from "./openAnomaly";
import type { ReportLimiter } from "./reportLimiter";
import type { AnomalyTables } from "./tables";

export interface ScreenErrorArrival {
  report: unknown;
  // What tells the host's sessions apart (never stored).
  sessionKey: string;
  userId: string;
  limiter: ReportLimiter;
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
    frames: frames.map((frame) => ({ ...frame, fn: redactText(frame.fn, 80) })),
  };
};

const flood = async (db: Db, setup: AnomalySetup, arrival: ScreenErrorArrival): Promise<void> => {
  const { userId, limiter, now } = arrival;
  const kind = setup.kinds.get(genericKindIds.reportFlood);
  if (!kind || limiter.take(`flood:${userId}`, now) > setup.limits.recordsPerCaseHour) return;
  const key = `${userId}:${setup.dayOf(now)}`;
  await openAnomaly(db, setup, { kind, key, data: {}, subject: userId, originId: null, userId, now });
};

// Its signature's key while it is open or the day still takes new ones; otherwise, «Other screen errors».
const keyOf = async (
  db: Db,
  setup: AnomalySetup,
  { report, now }: { report: ScreenErrorReport; now: Date },
): Promise<string> => {
  const kind = genericKindIds.screenError;
  const key = errorKey(screenSignature(report));
  const open = await db
    .selectFrom("anomaly")
    .select("id")
    .where("open_key", "=", `${kind}:${key}`)
    .executeTakeFirst();
  if (open) return key;
  const { today } = await db
    .selectFrom("anomaly")
    .select((eb) => eb.fn.countAll<number | string>().as("today"))
    .where("type", "=", kind)
    .where("day", "=", setup.dayOf(now))
    .where("key", "not like", `${kind}:${otherScreenErrorsKey}:%`)
    .executeTakeFirstOrThrow();
  // PostgreSQL answers counts as text.
  return Number(today) < setup.limits.newScreenErrorsPerDay ? key : otherScreenErrorsKey;
};

const keep = async (db: Db, setup: AnomalySetup, arrival: ScreenErrorArrival): Promise<boolean> => {
  if (arrival.limiter.take(arrival.sessionKey, arrival.now) > setup.limits.reportsPerSessionHour) {
    await flood(db, setup, arrival);
    return false;
  }
  const kind = setup.kinds.get(genericKindIds.screenError);
  const report = accepted(arrival.report, setup.limits.reportBytes);
  if (!kind || !report) return false;
  const key = await keyOf(db, setup, { report, now: arrival.now });
  const subject = key === otherScreenErrorsKey ? otherScreenErrorsKey : report.screen;
  await openAnomaly(db, setup, {
    kind,
    key,
    data: report,
    subject,
    originId: null,
    userId: null,
    now: arrival.now,
  });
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
