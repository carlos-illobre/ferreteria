// RF-SC-04, RF-SC-10 (ADR-0060 §2): what the application needs to open without the server: who is in with what they may do, and
// what Vender prices with. Sealed with this sign-in's key: if it opens, that is who is in. Without the customers.
import type { SignedInAccount } from "@shared/login/types";
import type { SellScreenData } from "@shared/sell/types";

export interface OfflineCopy {
  // Another version of the application may keep it otherwise: it is none.
  version: typeof offlineCopyVersion;
  account: SignedInAccount;
  sell: SellScreenData;
}

export const offlineCopyVersion = 1;

export const copyOf = (account: SignedInAccount, sell: SellScreenData): OfflineCopy => ({
  version: offlineCopyVersion,
  account,
  sell: { ...sell, customers: [] },
});
