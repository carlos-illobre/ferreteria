// CU-06: Productos against the backend (ADR-0028); mocks/api.ts has the same exports. The products themselves are
// the device's catalog (domain/DeviceCatalog, ADR-0029); their changes, domain/ProductEdits.
import { http } from "@lib/http/http";
import type { CatalogScreenData } from "@shared/catalog/types";
import type { CatalogData } from "./catalogData";

export const getCatalogData = async (): Promise<CatalogData> => {
  const { suppliers, markups } = await http.get<CatalogScreenData>("/api/catalog/catalog");
  return {
    suppliers,
    total: null,
    settings: { markups },
    query: "",
    supplier: null,
    openId: null,
  };
};
