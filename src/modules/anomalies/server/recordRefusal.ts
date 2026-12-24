// A request the screens never make (ADR-0052 §6, RF-AU-11): the host calls it with every refusal it answers, and only
// the codes it listed in suspiciousCodes open «suspiciousRequest», one per account and day that counts, with the
// requests it refused, each route and code with how many times. A flood writes little and hides nothing (S5 SRV-2):
// the limits an hour are per route and code of an account, and per account; the first of each route and code is
// written also past the account's; going past any limit is marked (isCapped); and with the list full, actions a
// permission refused take the place of the rest, which add to others. It goes to anomalies only, never to the audit.
// It never throws, so the answer is never changed. Call it outside the request's transaction: it opens its own.
import type { Kysely } from "kysely";
import * as v from "valibot";
import { genericKindIds, suspiciousRequestData } from "../shared/genericKinds";
import type { AnomalyKindDeclaration } from "../shared/types";
import type { AnomalySetup, ErrorLimits } from "./anomalySetup";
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

type Suspicious = v.InferOutput<typeof suspiciousRequestData>;
type Request = Suspicious["requests"][number];

// More than the actions a host may have, so none a permission refused is ever left out.
export const maxRequests = 200;

const nothing: Suspicious = { requests: [], others: 0, isCapped: false };

const before = async (db: Kysely<AnomalyTables>, openKey: string): Promise<Suspicious> => {
  const open = await db
    .selectFrom("anomaly")
    .select("data")
    .where("open_key", "=", openKey)
    .executeTakeFirst();
  const parsed = v.safeParse(suspiciousRequestData, JSON.parse(open?.data ?? "null"));
  return parsed.success ? parsed.output : nothing;
};

// An action somebody was not allowed says more than a page asked for or a body badly made.
const isAction = ({ where, code }: Pick<Request, "where" | "code">): boolean =>
  !where.startsWith("GET ") && !code.startsWith("invalid_");

const added = (requests: Request[], { where, code }: Refusal): Request[] => {
  const isSame = (request: Request): boolean => request.where === where && request.code === code;
  return requests.some(isSame)
    ? requests.map((request) => (isSame(request) ? { ...request, times: request.times + 1 } : request))
    : [...requests, { where, code, times: 1 }];
};

const withRequest = (data: Suspicious, refusal: Refusal, isCapped: boolean): Suspicious => {
  const all = added(data.requests, refusal);
  const ordered = [...all.filter(isAction), ...all.filter((request) => !isAction(request))];
  const left = ordered.slice(maxRequests).reduce((sum, { times }) => sum + times, 0);
  return {
    requests: ordered.slice(0, maxRequests),
    others: data.others + left,
    isCapped: data.isCapped || isCapped,
  };
};

const write = async (
  trx: Kysely<AnomalyTables>,
  setup: AnomalySetup,
  { kind, refusal, isCapped }: { kind: AnomalyKindDeclaration; refusal: Refusal; isCapped: boolean },
): Promise<void> => {
  const { userId, now } = refusal;
  const key = `${userId}:${setup.dayOf(now)}`;
  await openAnomaly(trx, setup, {
    kind,
    key,
    data: withRequest(await before(trx, `${kind.id}:${key}`), refusal, isCapped),
    subject: userId,
    originId: null,
    userId,
    now,
  });
};

// Whether this one is written, and whether it is the one that goes past a limit.
const counted = ({ userId, where, code, limiter, now }: Refusal, limits: ErrorLimits) => {
  const ofCase = limiter.take(`${userId}|${where}|${code}`, now) - limits.recordsPerCaseHour;
  const ofAccount = limiter.take(userId, now) - limits.recordsPerAccountHour;
  const isFirst = ofCase === 1 - limits.recordsPerCaseHour;
  const isCapped = ofCase === 1 || ofAccount === 1;
  return { isWritten: isFirst || isCapped || (ofCase <= 0 && ofAccount <= 0), isCapped };
};

export const recordRefusal = async (
  db: Kysely<AnomalyTables>,
  setup: AnomalySetup,
  refusal: Refusal,
): Promise<void> => {
  try {
    const kind = setup.kinds.get(genericKindIds.suspiciousRequest);
    if (!kind || !setup.suspiciousCodes.includes(refusal.code)) return;
    const { isWritten, isCapped } = counted(refusal, setup.limits);
    if (isWritten) await db.transaction().execute((trx) => write(trx, setup, { kind, refusal, isCapped }));
  } catch {
    // Recording it never changes the refusal the person gets.
  }
};
