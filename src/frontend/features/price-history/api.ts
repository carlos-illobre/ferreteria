import { suppliers } from "@domain/mocks/suppliers";
import type { PriceChange, PriceImport } from "@shared/lists/types";
import { priceChanges } from "./mocks/priceChanges";
import { priceImports } from "./mocks/priceImports";

export interface HistoryData {
  // Newest first.
  imports: PriceImport[];
  changes: Record<string, PriceChange[]>;
  suppliers: string[];
}

// Mock data until the backend exists: the imports kept of every supplier (RF-LP-07).
export const getHistoryData = async (): Promise<HistoryData> => ({
  imports: priceImports,
  changes: priceChanges,
  suppliers,
});
