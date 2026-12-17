// CU-11 RF-IN-04 RF-IN-05 RF-IN-10 RF-IN-13: Inventario against the backend (ADR-0028); mocks/api.ts has
// the same exports. The products themselves are the device's catalog (domain/DeviceCatalog, ADR-0029); what changes
// of them, domain/ProductEdits.
import { http } from "@lib/http/http";
import type { CountSaved, CountScreenData, SaveCount } from "@shared/count/types";
import type { CountData } from "./countData";

export const getCountData = async (): Promise<CountData> => {
  const data = await http.get<CountScreenData>("/api/count/count");
  return {
    ...data,
    // The products have no drawing of their own: every suggestion shows a package.
    icons: {},
    // RF-IN-13: it opens with the best seller not counted yet, and the other suggestions under it.
    productId: data.suggestions[0]?.productId ?? null,
    typed: "",
  };
};

// RF-IN-04: sent once «Deshacer» is gone (ADR-0027 §3); «Reintentar» sends it with the same key.
export const saveCount = (count: SaveCount, key?: string): Promise<CountSaved> =>
  http.post("/api/count/save", count, key);
