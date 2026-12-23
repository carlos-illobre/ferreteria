// A request the screens never make (ADR-0052 §6, RF-AU-11): the host calls it with every refusal it answers, and only
// the codes it listed in suspiciousCodes open «suspiciousRequest», one per account and day that counts, with the
// requests it refused (each route and code once, up to 20). It goes to anomalies only, never to the audit. It never
// throws, so the answer is never changed.
import type { Kysely } from "kysely";
import * as v from "valibot";
import { genericKindIds, suspiciousRequestData } from "../shared/genericKinds";
import type { AnomalySetup } from "./anomalySetup";
import { openAnomaly } from "./openAnomaly";
import type { AnomalyTables } from "./tables";

export interface Refusal {
  userId: string;
  // The declared route, never the address with its ids.
  where: string;
  code: string;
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

const withRequest = (requests: Requests, { where, code }: Refusal): Requests =>
  requests.some((request) => request.where === where && request.code === code)
    ? requests
    : [...requests, { where, code }].slice(0, maxRequests);

export const recordRefusal = async (
  db: Kysely<AnomalyTables>,
  setup: AnomalySetup,
  refusal: Refusal,
): Promise<void> => {
  try {
    const kind = setup.kinds.get(genericKindIds.suspiciousRequest);
    if (!kind || !setup.suspiciousCodes.includes(refusal.code)) return;
    const key = `${refusal.userId}:${setup.dayOf(refusal.now)}`;
    const requests = withRequest(await requestsBefore(db, `${kind.id}:${key}`), refusal);
    await openAnomaly(db, setup, {
      kind,
      key,
      data: { requests },
      subject: refusal.userId,
      originId: null,
      userId: refusal.userId,
      now: refusal.now,
    });
  } catch {
    // Recording it never changes the refusal the person gets.
  }
};
