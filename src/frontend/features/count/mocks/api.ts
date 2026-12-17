// The mock backend (ADR-0046): what api.ts exports, answered in memory for pnpm dev, the previews, the visual
// tests and the stores' tests. The products are the device's catalog (domain/DeviceCatalog, its own mocks).
import { linkedPhoneOwner } from "@domain/mocks/linkedPhoneOwner";
import { pricingSettings } from "@domain/mocks/pricingSettings";
import type { CatalogSaved } from "@shared/catalog/types";
import type { CountSaved, SaveCount } from "@shared/count/types";
import type { CountData } from "../countData";
import {
  countedToday,
  countFacts,
  countPlaces,
  countProgress,
  countSuggestions,
  productIcons,
} from "./countSheet";

// Mock data until the backend exists: how the inventory goes and what was counted today.
export const getCountData = async (): Promise<CountData> => ({
  places: countPlaces,
  facts: countFacts,
  today: countedToday,
  suggestions: countSuggestions,
  icons: productIcons,
  progress: countProgress,
  unitSteps: pricingSettings.unitSteps,
  countDiff: 1,
  phoneOwner: linkedPhoneOwner,
  productId: "p2",
  typed: "",
});

// RF-IN-04: the backend keeps the count.
export const saveCount: (count: SaveCount, key?: string) => Promise<CountSaved> = async () => ({
  version: 1,
});

// RF-VE-10: the backend keeps the product's new barcode.
export const saveBarcode: (
  productId: string,
  barcode: string | null,
) => Promise<CatalogSaved> = async () => ({
  version: 1,
});
