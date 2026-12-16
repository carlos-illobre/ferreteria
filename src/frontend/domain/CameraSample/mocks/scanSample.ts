// ADR-0035 (mocks mode): scanning reads a product's own barcode, a different one on each screen.
import { products as allProducts } from "@domain/mocks/products";
import type { Product } from "@shared/sell/types";
import type { ScanSampleOf, scanSample as deviceSample } from "../scanSample";
import { isDeviceCamera } from "./isDeviceCamera";
import { simulatedCamera } from "./simulatedCamera";

const READ: Record<Exclude<ScanSampleOf["screen"], "count">, string> = {
  catalog: "p6",
  orders: "p3",
  sell: "p5",
};

// Inventario reads the next product not counted yet.
const readOf = ({ screen, products, currentId = null }: ScanSampleOf): Product | undefined =>
  screen === "count"
    ? (products.find(({ id, isCounted, barcode }) => !isCounted && barcode && id !== currentId) ??
      products[0])
    : (products.find(({ id }) => id === READ[screen]) ?? allProducts.find(({ id }) => id === READ[screen]));

export const scanSample: typeof deviceSample = (of: ScanSampleOf) =>
  isDeviceCamera() ? null : simulatedCamera(readOf(of) as Product);
