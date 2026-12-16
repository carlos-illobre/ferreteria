// The mock backend (ADR-0046): api.ts re-exports it until its slice connects it, with these same exports.
import { mockDelay } from "@lib/dev/mockDelay";
import type { IconName } from "@lib/ui/index";
import type { CameraSample } from "@domain/CameraSample/CameraSample";
import { productSample, scanSample } from "@domain/mocks/cameraSample";
import { linkedPhoneOwner } from "@domain/mocks/linkedPhoneOwner";
import { pricingSettings } from "@domain/mocks/pricingSettings";
import { products } from "@domain/mocks/products";
import type { StockPlace } from "@shared/catalog/types";
import type { CountedToday, CountFacts, CountProgress, CountSuggestion } from "@shared/count/types";
import type { Product, SaleUnit } from "@shared/sell/types";
import {
  countedToday,
  countFacts,
  countPlaces,
  countProgress,
  countSuggestions,
  productIcons,
} from "./countSheet";

export interface CountData {
  products: Product[];
  places: Record<string, StockPlace>;
  facts: Record<string, CountFacts>;
  today: CountedToday[];
  suggestions: CountSuggestion[];
  // The icon each suggestion is drawn with.
  icons: Record<string, IconName>;
  progress: CountProgress;
  // RF-VE-07: how a product sold by fractions is counted.
  unitSteps: Record<SaleUnit, number>;
  phoneOwner: string | null;
  // What the screen opens with: the product being counted and what was typed.
  productId: string | null;
  typed: string;
}

// Mock data until the backend exists: the products, how the inventory goes and what was counted today.
export const getCountData = async (): Promise<CountData> => ({
  products,
  places: countPlaces,
  facts: countFacts,
  today: countedToday,
  suggestions: countSuggestions,
  icons: productIcons,
  progress: countProgress,
  unitSteps: pricingSettings.unitSteps,
  phoneOwner: linkedPhoneOwner,
  productId: "p2",
  typed: "",
});

// Saving a count waits for the backend a moment, as Guardar would.
export const saveCount = async (): Promise<void> => mockDelay(500);

// The simulated camera reads the next product not counted yet.
export const getScanSample = (all: Product[], currentId: string | null): CameraSample => {
  const next = all.find(({ id, isCounted, barcode }) => !isCounted && barcode && id !== currentId) ?? all[0];
  return scanSample(next as Product);
};

// A photo of the product reads the product itself.
export const getProductSample = productSample;
