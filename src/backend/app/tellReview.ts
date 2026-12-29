// RF-SC-16 (ADR-0060 §5): what could not be recorded by itself goes to Anomalías and Actividad, with what it was; the device is
// told why.
import type { Transaction } from "kysely";
import type { InReview } from "@modules/offline-queue/server/offlineSetup";
import type { Database } from "@backend/db/schema";
import type { OfflineKept } from "@shared/offline/types";
import type { AppOfflineKind, OfflineSummary } from "./appOfflineKind";
import { auditSummary } from "./audit";
import { openAnomaly } from "./openAnomaly";

const unread: OfflineSummary = { subject: "No se puede leer qué se vendió", facts: [] };

const summaryOf = async (
  trx: Transaction<Database>,
  operation: InReview["operation"],
  kinds: Record<string, AppOfflineKind>,
): Promise<OfflineSummary> => {
  if (!operation || !Object.hasOwn(kinds, operation.kind)) return unread;
  const { summary } = kinds[operation.kind] as AppOfflineKind;
  return (await summary(trx, operation.data)) ?? unread;
};

export const tellReview = async (
  trx: Transaction<Database>,
  { id, userId, doneAt, reasons, now, operation }: InReview,
  kinds: Record<string, AppOfflineKind>,
): Promise<OfflineKept> => {
  const { subject, facts } = await summaryOf(trx, operation, kinds);
  await openAnomaly(trx, {
    ...{ type: "offlineForReview", data: { reviewId: id, reasons, doneAt: doneAt.toISOString(), facts } },
    ...{ key: id, subject, originId: null, userId, now },
  });
  auditSummary({ type: "offline.kept" });
  return { doneAt: doneAt.toISOString(), reasons };
};
