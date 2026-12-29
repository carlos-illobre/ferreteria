// What of Vender can be done without internet and arrive later (ADR-0060 §2): a sale. app/offlineSetup joins it by glob.
import type { AppOfflineKind } from "@backend/app/appOfflineKind";
import { offlineSaleReasons } from "./offlineSaleReasons";
import { offlineSaleSummary } from "./offlineSaleSummary";
import { recordOfflineSale } from "./recordOfflineSale";

export const offlineKinds: Record<string, AppOfflineKind> = {
  sale: {
    versions: [1],
    reasons: offlineSaleReasons,
    record: recordOfflineSale,
    summary: offlineSaleSummary,
  },
};
