// CU-25, RF-SC-16 (ADR-0060 §5): «Registrar igual» records the sale as it was, checking everything again but the reasons that
// were shown; «No registrar» leaves it out. Actividad names both: who decides is who acts; who made it, the person it is
// about.
import type { Transaction } from "kysely";
import { decideReview } from "@modules/offline-queue/server/decideReview";
import { ApiError } from "@modules/request-guard/server/apiError";
import { auditSummary } from "@backend/app/audit";
import { catalogVersion } from "@backend/app/catalogVersion";
import { offlineSetup } from "@backend/app/offlineSetup";
import type { Database } from "@backend/db/schema";
import { offlineAnomalyKinds } from "@shared/anomalies/kinds/offlineAnomalyKinds";
import { parsed } from "./anomalyLook";
import type { Done, Way } from "./anomalyWays";

const nameOf = async (trx: Transaction<Database>, userId: string): Promise<string> => {
  const user = await trx
    .selectFrom("authorized_user")
    .select(["name", "email"])
    .where("id", "=", userId)
    .executeTakeFirstOrThrow();
  return user.name ?? user.email;
};

// Who made it, and what it was as the anomaly says it: also of one's own, and also when nothing was recorded.
const noteWhat = async (
  trx: Transaction<Database>,
  isRecorded: boolean,
  { userId, reviewId, subject }: { userId: string; reviewId: string; subject: string },
): Promise<void> => {
  const targets = [
    { kind: "person", id: userId, name: await nameOf(trx, userId) },
    { kind: "offlineSale", id: reviewId, name: subject },
  ];
  if (isRecorded) auditSummary({ type: "anomalies.saleRecorded", targets });
  else auditSummary({ type: "anomalies.saleLeftOut", targets });
};

export const decideOffline =
  (isRecorded: boolean) =>
  async (trx: Transaction<Database>, { anomaly, now, seen = [] }: Way): Promise<Done> => {
    const facts = parsed(offlineAnomalyKinds.offlineForReview.data, anomaly.data);
    // Nothing to decide on: it is only marked.
    if (!facts) return {};
    const { reviewId } = facts;
    const decision = { id: reviewId, isRecorded, accepted: seen, now };
    const decided = await decideReview(trx, offlineSetup, decision);
    if (!decided) throw new ApiError(409, "anomaly_not_open", "Somebody decided it before.");
    await noteWhat(trx, isRecorded, { userId: decided.userId, reviewId, subject: anomaly.subject });
    return isRecorded ? { version: await catalogVersion(trx), doneAt: decided.doneAt } : {};
  };
