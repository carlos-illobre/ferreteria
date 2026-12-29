// The mock backend (ADR-0046): what api.ts exports, answered in memory for pnpm dev, the previews, the visual
// tests and the stores' tests. The products are the device's catalog (domain/DeviceCatalog, its own mocks).
import { HttpError } from "@lib/http/HttpError";
import { mockDelay } from "@lib/dev/mockDelay";
import { customers } from "@domain/mocks/customers";
import { pricingSettings } from "@domain/mocks/pricingSettings";
import type { ChargeDone, ChargeSale, CheckPrices, PriceCheck } from "@shared/sell/types";
import type { SellData } from "../sellData";
import { paymentMethods } from "./paymentMethods";
import { saleWithFourLines } from "./saleWithFourLines";

// The sale in progress and what it needs to price and charge it; the manual prices come with the products.
export const getSellData = async (): Promise<SellData> => ({
  sale: saleWithFourLines,
  customers,
  paymentMethods,
  settings: pricingSettings,
  manualPrices: {},
});

// RF-PR-13: checking the prices takes a moment; the invented ones never change.
export const checkPrices: (check: CheckPrices) => Promise<PriceCheck> = async () => {
  await mockDelay(900);
  return { newPrices: [], approval: "approved" };
};

// What comes of each charge, in order: ?charge=refused,lost,silent (S11 NEW-7, the window at «Salir»); any other is saved.
const outcomes = (new URLSearchParams(globalThis.location?.search).get("charge") ?? "").split(",");
const failure = (status: number): HttpError =>
  new HttpError({ kind: "saveFailed", status, code: null, message: "invented" });

// CU-09 step 5: the backend records the sale and takes out the stock.
export const saveCharge: (sale: ChargeSale, key: string) => Promise<ChargeDone> = async () => {
  const outcome = outcomes.shift();
  if (outcome === "refused") throw failure(500);
  if (outcome === "lost") throw failure(502);
  if (outcome === "silent") return new Promise(() => undefined);
  return { saleId: "s1", total: 0 };
};
