// RF-SC-16 (ADR-0060 §5): what could not be recorded by itself goes to Anomalías and Actividad; the device is told why.
import type { Transaction } from "kysely";
import type { InReview } from "@modules/offline-queue/server/offlineSetup";
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import { auditSummary } from "@backend/app/audit";
import { businessDay } from "@backend/app/businessDay";
import { openAnomaly } from "@backend/app/openAnomaly";
import { shopClock } from "@backend/app/shopClock";
import type { Database } from "@backend/db/schema";
import type { OfflineKept } from "@shared/offline/types";

export const tellReview = async (
  trx: Transaction<Database>,
  { id, userId, doneAt, reasons, now }: InReview,
): Promise<OfflineKept> => {
  await openAnomaly(trx, {
    ...{ type: "offlineForReview", data: { reviewId: id, reasons } },
    ...{ key: id, subject: `Hecha el ${dayMonth(businessDay(doneAt))} a las ${shopClock(doneAt)}` },
    ...{ originId: null, userId, now },
  });
  auditSummary({ type: "offline.kept" });
  return { doneAt: doneAt.toISOString(), reasons };
};
