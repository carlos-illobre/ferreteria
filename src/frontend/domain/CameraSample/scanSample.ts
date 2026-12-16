// ADR-0035: scanning uses the device's camera, so there is no sample; mocks mode puts mocks/scanSample.ts in
// its place, where each screen's simulated camera reads a product of its own.
import type { Product } from "@shared/sell/types";
import type { CameraSample } from "./CameraSample";

export interface ScanSampleOf {
  screen: "catalog" | "count" | "orders" | "sell";
  products: Product[];
  // Inventario: the product on screen (the simulated camera reads another one).
  currentId?: string | null;
}

export const scanSample: (of: ScanSampleOf) => CameraSample | null = () => null;
