// A kind of operation a feature declares in its offlineKinds.ts (ADR-0060 §5): the module's, and how it reads when it waits
// for a review.
import type { Transaction } from "kysely";
import type { OfflineKind } from "@modules/offline-queue/server/offlineSetup";
import type { Database } from "@backend/db/schema";

export interface OfflineSummary {
  // «2 productos · $ 7.000 · Mercado Pago».
  subject: string;
  // What it has, one line each, only as text.
  facts: [string, string][];
}

export interface AppOfflineKind extends OfflineKind<Database> {
  // null: what arrived cannot be read as one.
  summary: (trx: Transaction<Database>, data: unknown) => Promise<OfflineSummary | null>;
}
