import { devCase } from "@lib/dev/devCase";
import type { IconName } from "@lib/ui/index";
import type { CameraSample } from "@domain/CameraSample/CameraSample";
import { cameraSample } from "@domain/mocks/cameraSample";
import { linkedPhoneOwner } from "@domain/mocks/linkedPhoneOwner";
import { pricingSettings } from "@domain/mocks/pricingSettings";
import { products } from "@domain/mocks/products";
import { unknownBarcode } from "@domain/mocks/unknownBarcode";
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
} from "./mocks/countSheet";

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

// ?case= (development only) picks each case of the mockup's «Estados» panel.
type Opening = Pick<CountData, "productId" | "typed">;
const first: Opening = { productId: "p2", typed: "" };
const cases: Record<string, Opening> = {
  first,
  diff: { productId: "p6", typed: "9" },
  decimal: { productId: "p7", typed: "84,5" },
  empty: { productId: null, typed: "" },
};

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
  ...(cases[devCase() ?? ""] ?? first),
});

// Saving a count waits for the backend, as Guardar would (docs/ux/maqueta count.html Mock.busy 500).
export const saveCount = async (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 500));

// The simulated camera reads the next product not counted yet (the mockup's scan), or, with
// ?code=unknown (the «Escaneo» state), a code no product has.
export const getScanSample = (all: Product[], currentId: string | null): CameraSample => {
  const next = all.find(({ id, isCounted, barcode }) => !isCounted && barcode && id !== currentId) ?? all[0];
  return cameraSample(next as Product, devCase("code") === "unknown" ? unknownBarcode : undefined);
};

// A photo of the product reads the product itself.
export const getProductSample = (product: Product): CameraSample => cameraSample(product, unknownBarcode);
