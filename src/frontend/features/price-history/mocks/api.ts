// The mock backend (ADR-0046): what api.ts exports, answered in memory for pnpm dev, the previews, the visual tests
// and the stores' tests: every import comes with its changes.
import { suppliers } from "@domain/mocks/suppliers";
import type { PriceChange } from "@shared/lists/types";
import type { HistoryData } from "@shared/price-history/types";
import { priceChanges } from "./priceChanges";
import { priceImports } from "./priceImports";

export const getHistoryData: (wanted: string | null) => Promise<HistoryData> = async () => ({
  imports: priceImports,
  changes: priceChanges,
  suppliers,
});

export const listChanges = async (importId: string): Promise<PriceChange[]> => priceChanges[importId] ?? [];
