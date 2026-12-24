// A request the screens never make (ADR-0052 §6, RF-AU-11): the host calls it with every refusal it answers, and only
// the codes it listed in suspiciousCodes open «suspiciousRequest», one per account and day that counts, with the
// requests it refused (each route and code once, with how many times, up to 20). Past the limit of writes an hour of
// one account it writes nothing. It goes to anomalies only, never to the audit. It never throws, so the answer is
// never changed. Call it outside the request's transaction: it opens its own.
import type { Kysely } from "kysely";
import * as v from "valibot";
import { genericKindIds, suspiciousRequestData } from "../shared/genericKinds";
import type { AnomalyKindDeclaration } from "../shared/types";
import type { AnomalySetup } from "./anomalySetup";
import { openAnomaly } from "./openAnomaly";
import type { ReportLimiter } from "./reportLimiter";
import type { AnomalyTables } from "./tables";

export interface Refusal {
  userId: string;
  // The declared route, never the address with its ids.
  where: string;
  code: string;
  limiter: ReportLimiter;
  now: Date;
}

type Requests = v.InferOutput<typeof suspiciousRequestData>["requests"];

const maxRequests = 20;

const requestsBefore = async (db: Kysely<AnomalyTables>, openKey: string): Promise<Requests> => {
  const open = await db
    .selectFrom("anomaly")
    .select("data")
    .where("open_key", "=", openKey)
    .executeTakeFirst();
  const parsed = v.safeParse(suspiciousRequestData, JSON.parse(open?.data ?? "null"));
  return parsed.success ? parsed.output.requests : [];
};

const withRequest = (requests: Requests, { where, code }: Refusal): Requests => {
  const isSame = (request: Requests[number]): boolean => request.where === where && request.code === code;
  return requests.some(isSame)
    ? requests.map((request) => (isSame(request) ? { ...request, times: request.times + 1 } : request))
    : [...requests, { where, code, times: 1 }].slice(0, maxRequests);
};

const write = async (
  trx: Kysely<AnomalyTables>,
  setup: AnomalySetup,
  { kind, refusal }: { kind: AnomalyKindDeclaration; refusal: Refusal },
): Promise<void> => {
  const { userId, now } = refusal;
  const key = `${userId}:${setup.dayOf(now)}`;
  const requests = withRequest(await requestsBefore(trx, `${kind.id}:${key}`), refusal);
  await openAnomaly(trx, setup, {
    kind,
    key,
    data: { requests },
    subject: userId,
    originId: null,
    userId,
    now,
  });
};

export const recordRefusal = async (
  db: Kysely<AnomalyTables>,
  setup: AnomalySetup,
  refusal: Refusal,
): Promise<void> => {
  try {
    const kind = setup.kinds.get(genericKindIds.suspiciousRequest);
    if (!kind || !setup.suspiciousCodes.includes(refusal.code)) return;
    if (refusal.limiter.take(refusal.userId, refusal.now) > setup.limits.recordsPerCaseHour) return;
    await db.transaction().execute((trx) => write(trx, setup, { kind, refusal }));
  } catch {
    // Recording it never changes the refusal the person gets.
  }
};
