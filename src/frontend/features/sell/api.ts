// CU-09 CU-07 RF-PR-13: Vender against the backend (ADR-0028); mocks/api.ts has the same
// exports. The products themselves are the device's catalog (domain/DeviceCatalog, ADR-0029).
import { http } from "@lib/http/http";
import type { ChargeDone, ChargeSale, CheckPrices, PriceCheck, SellScreenData } from "@shared/sell/types";
import type { SellData } from "./sellData";

export const getSellData = async (): Promise<SellData> => ({
  ...(await http.get<SellScreenData>("/api/sell/sell")),
  sale: { lines: [], isCharged: false },
});

// RF-PR-13: before charging, the server says which products the device priced with old data.
export const checkPrices = (check: CheckPrices): Promise<PriceCheck> =>
  http.post("/api/sell/checkPrices", check);

// CU-09 step 5, ADR-0027 §3: sent 5 s after «Cobrar»; «Reintentar» sends it again with the same key.
export const saveCharge = (sale: ChargeSale, key: string): Promise<ChargeDone> =>
  http.post("/api/sell/charge", sale, key);
