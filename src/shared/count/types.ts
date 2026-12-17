// What Inventario exchanges with the backend (CU-11).
import type { InferOutput } from "valibot";
import type { StockPlace } from "../catalog/types";
import type { SaleUnit } from "../sell/types";
import type { saveCountSchema } from "./schemas";

// RF-IN-10: how much of what sold in the last `days` is already counted, how many products and the
// value of their stock.
export interface CountProgress {
  days: number;
  percent: number;
  counted: number;
  value: number;
}

// What the screen shows of the product being counted, besides its stock.
export interface CountFacts {
  // Sold in the progress' days, in its unit.
  sold: number;
  // The last count («14/11»); null while it was never counted.
  countedAt: string | null;
}

// A product counted today, as «Contados hoy» lists it.
export interface CountedToday {
  productId: string;
  quantity: number;
  time: string;
}

// RF-IN-13: the best sellers not counted yet, with the part of the shop they are in.
export interface CountSuggestion {
  productId: string;
  // «Pasillo 4»: the first part of its location; null without one.
  area: string | null;
  sales: number;
}

// GET /api/count/count: what Inventario shows besides the products, which come from the device's catalog
// (ADR-0029). Places and facts only of the products that have them.
export interface CountScreenData {
  places: Record<string, StockPlace>;
  facts: Record<string, CountFacts>;
  today: CountedToday[];
  suggestions: CountSuggestion[];
  progress: CountProgress;
  // RF-VE-07: how a product sold by fractions is counted.
  unitSteps: Record<SaleUnit, number>;
  // RF-AN-03: the difference, in the product's unit, from which a count is an anomaly.
  countDiff: number;
}

export type SaveCount = InferOutput<typeof saveCountSchema>;

// A count saved: the catalog version it left (ADR-0029 §3).
export interface CountSaved {
  version: number;
}
