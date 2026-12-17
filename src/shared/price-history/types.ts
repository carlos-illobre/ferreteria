// What Historial de precios exchanges with the backend (CU-04, RF-LP-07).
import type { PriceChange, PriceImport } from "../lists/types";

export interface HistoryData {
  // Newest first.
  imports: PriceImport[];
  // The changes of each import loaded: the open one comes with the screen, the others when chosen.
  changes: Record<string, PriceChange[]>;
  suppliers: string[];
}
