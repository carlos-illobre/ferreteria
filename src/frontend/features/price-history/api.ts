// CU-04 RF-LP-07 P-12b: Historial de precios against the backend (ADR-0028); mocks/api.ts has the same exports.
import { http } from "@lib/http/http";
import type { PriceChange } from "@shared/lists/types";
import type { HistoryData } from "@shared/price-history/types";

// wanted: the import opened from Planillas (?imp=); without it, the newest one.
export const getHistoryData = (wanted: string | null): Promise<HistoryData> =>
  http.get(`/api/price-history/history${wanted ? `?imp=${encodeURIComponent(wanted)}` : ""}`);

// The changes of another import, when it is chosen.
export const listChanges = (importId: string): Promise<PriceChange[]> =>
  http.get(`/api/price-history/changes?imp=${encodeURIComponent(importId)}`);
