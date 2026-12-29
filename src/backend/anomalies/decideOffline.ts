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

const noteWho = async (trx: Transaction<Database>, isRecorded: boolean, userId: string): Promise<void> => {
  const targets = [{ kind: "person", id: userId, name: await nameOf(trx, userId) }];
  if (isRecorded) auditSummary({ type: "anomalies.saleRecorded", targets });
  else auditSummary({ type: "anomalies.saleLeftOut", targets });
};

export const decideOffline =
  (isRecorded: boolean) =>
  async (trx: Transaction<Database>, { anomaly, now }: Way): Promise<Done> => {
    const facts = parsed(offlineAnomalyKinds.offlineForReview.data, anomaly.data);
    // Nothing to decide on: it is only marked.
    if (!facts) return {};
    const decided = await decideReview(trx, offlineSetup, { id: facts.reviewId, isRecorded, now });
    if (!decided) throw new ApiError(409, "anomaly_not_open", "Somebody decided it before.");
    await noteWho(trx, isRecorded, decided.userId);
    return isRecorded ? { version: await catalogVersion(trx), doneAt: decided.doneAt } : {};
  };
