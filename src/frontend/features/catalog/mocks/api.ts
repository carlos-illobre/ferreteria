// The mock backend (ADR-0046): what api.ts exports, answered in memory for pnpm dev, the previews, the visual
// tests and the stores' tests. The products are the device's catalog (domain/DeviceCatalog, its own mocks).
import { pricingSettings } from "@domain/mocks/pricingSettings";
import { suppliers } from "@domain/mocks/suppliers";
import type { CatalogData } from "../catalogData";

export const getCatalogData = async (): Promise<CatalogData> => ({
  suppliers,
  total: 7005,
  settings: pricingSettings,
  query: "",
  supplier: null,
  openId: "p3",
});
