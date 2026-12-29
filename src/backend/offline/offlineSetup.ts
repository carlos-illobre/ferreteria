// Where Ferrebress plugs in the offline-queue module's server side (ADR-0060 §9): the operations each feature declares in its
// offlineKinds.ts, joined by glob like the routes; the limits; and what is told when one waits for a review.
import type { InReview, OfflineKind, OfflineSetup } from "@modules/offline-queue/server/offlineSetup";
import { newId } from "@backend/app/newId";
import type { Database } from "@backend/db/schema";
import { securityLimits } from "@shared/security/securityLimits";
import { tellReview } from "./tellReview";

const files = import.meta.glob<{ offlineKinds: Record<string, OfflineKind<Database>> }>(
  "../*/offlineKinds.ts",
  { eager: true },
);

export const offlineSetup: OfflineSetup<Database> = {
  kinds: Object.assign({}, ...Object.values(files).map(({ offlineKinds }) => offlineKinds)) as Record<
    string,
    OfflineKind<Database>
  >,
  onReview: (trx, review: InReview) => tellReview(trx, review),
  newId,
  limits: {
    keyDays: securityLimits.offlineKeyDays,
    openReviews: securityLimits.offlineOpenReviews,
    hourlyEntries: securityLimits.offlineEntriesPerHour,
  },
};
