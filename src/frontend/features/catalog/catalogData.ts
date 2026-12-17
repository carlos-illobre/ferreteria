// CU-06 RF-LP-08 RF-PR-02: what Productos loads from its api.ts.
import type { PricingSettings } from "@shared/sell/types";

// What Productos opens with besides the products, which come from the device's catalog (ADR-0029).
export interface CatalogData {
  // Every supplier, also one without products (RF-LP-08).
  suppliers: string[];
  // How many products all the lists have; null: as many as the device has.
  total: number | null;
  settings: Pick<PricingSettings, "markups">;
  phoneOwner: string | null;
  // What the screen opens with: the search, the supplier and the product in sight.
  query: string;
  supplier: string | null;
  openId: string | null;
}
