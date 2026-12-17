// CU-11 RF-IN-04 RF-IN-05 RF-IN-10 RF-IN-13 RF-VE-10: Inventario against the backend (ADR-0028); mocks/api.ts has
// the same exports. The products themselves are the device's catalog (domain/DeviceCatalog, ADR-0029).
import { http } from "@lib/http/http";
import type { CatalogSaved } from "@shared/catalog/types";
import type { CountSaved, CountScreenData, SaveCount } from "@shared/count/types";
import type { CountData } from "./countData";

export const getCountData = async (): Promise<CountData> => {
  const data = await http.get<CountScreenData>("/api/count/count");
  return {
    ...data,
    // The products have no drawing of their own: every suggestion shows a package.
    icons: {},
    // The linked phone comes with the sign-in by QR and its presence (CU-01, V2): until then, none.
    phoneOwner: null,
    // RF-IN-13: it opens with the best seller not counted yet, and the other suggestions under it.
    productId: data.suggestions[0]?.productId ?? null,
    typed: "",
  };
};

// RF-IN-04: sent once «Deshacer» is gone (ADR-0027 §3); «Reintentar» sends it with the same key.
export const saveCount = (count: SaveCount, key?: string): Promise<CountSaved> =>
  http.post("/api/count/save", count, key);

// RF-VE-10: a code read that no product had stays with this one; null takes it away («Deshacer»).
export const saveBarcode = (productId: string, barcode: string | null): Promise<CatalogSaved> =>
  http.post("/api/catalog/barcode", { productId, barcode });
