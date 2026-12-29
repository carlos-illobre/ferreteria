// Where Ferrebress plugs in the offline-queue module's server side (ADR-0060 §9): the operations each feature declares in its
// offlineKinds.ts, joined by glob like the routes; the limits; and what is told when one waits for a review.
import type { InReview, OfflineSetup } from "@modules/offline-queue/server/offlineSetup";
import type { AppOfflineKind } from "./appOfflineKind";
import { isAccountGone } from "./isAccountGone";
import { newId } from "./newId";
import type { Database } from "@backend/db/schema";
import { securityLimits } from "@shared/security/securityLimits";
import { tellReview } from "./tellReview";

const files = import.meta.glob<{ offlineKinds: Record<string, AppOfflineKind> }>("../*/offlineKinds.ts", {
  eager: true,
});

const kinds: Record<string, AppOfflineKind> = Object.assign(
  {},
  ...Object.values(files).map(({ offlineKinds }) => offlineKinds),
);

export const offlineSetup: OfflineSetup<Database> = {
  kinds,
  onReview: (trx, review: InReview) => tellReview(trx, review, kinds),
  isAccountGone,
  newId,
  limits: {
    keyDays: securityLimits.offlineKeyDays,
    openReviews: securityLimits.offlineOpenReviews,
    hourlyEntries: securityLimits.offlineEntriesPerHour,
  },
};
