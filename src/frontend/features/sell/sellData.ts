// CU-09 CU-07 RF-VE-03 RF-VE-04: what Vender loads from its api.ts.
import type { Sale, SellScreenData } from "@shared/sell/types";

// What Vender opens with besides the products, which come from the device's catalog (ADR-0029).
export interface SellData extends SellScreenData {
  // The sale it opens with when none was kept on the device (RF-GE-04): empty against the server.
  sale: Sale;
}
