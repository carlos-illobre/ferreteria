// CU-06 CU-07 CU-08: what a product's own screen loads from its api.ts.
import type { ProductFile } from "@shared/catalog/types";
import type { PricingSettings } from "@shared/sell/types";

export interface ProductData {
  file: ProductFile;
  // RF-PR-02: the markups offered.
  settings: Pick<PricingSettings, "markups">;
  phoneOwner: string | null;
}
