import { devCase } from "@lib/dev/devCase";
import { suppliers } from "@domain/mocks/suppliers";
import type { PriceChange, PriceImport } from "@shared/lists/types";
import { priceChanges } from "./mocks/priceChanges";
import { firstImport, priceImports } from "./mocks/priceImports";

export interface HistoryData {
  // Newest first.
  imports: PriceImport[];
  changes: Record<string, PriceChange[]>;
  suppliers: string[];
}

// ?case= (development only) is the case of the mockup's «Estados» panel.
const importsOf = (name: string | null): PriceImport[] => {
  if (name === "empty") return [];
  return name === "first" ? [firstImport] : priceImports;
};

// Mock data until the backend exists: the imports kept of every supplier (RF-LP-07).
export const getHistoryData = async (): Promise<HistoryData> => ({
  imports: importsOf(devCase()),
  changes: priceChanges,
  suppliers,
});
