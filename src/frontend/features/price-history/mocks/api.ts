// The mock backend (ADR-0046): api.ts re-exports it until its slice connects it, with these same exports.
import { suppliers } from "@domain/mocks/suppliers";
import type { PriceChange, PriceImport } from "@shared/lists/types";
import { priceChanges } from "./priceChanges";
import { priceImports } from "./priceImports";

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
