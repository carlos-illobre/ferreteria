// What of Vender can be done without internet and arrive later (ADR-0060 §2): a sale. backend/offline joins it by glob.
import { offlineSaleReasons } from "./offlineSaleReasons";
import { recordOfflineSale } from "./recordOfflineSale";

export const offlineKinds = {
  sale: { versions: [1], reasons: offlineSaleReasons, record: recordOfflineSale },
};
