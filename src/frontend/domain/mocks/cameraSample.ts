import { devCase } from "@lib/dev/devCase";
import type { Product } from "@shared/sell/types";
import type { CameraSample } from "@domain/CameraSample/CameraSample";
import { drawings } from "./productDrawings";
import { productPhoto } from "./productPhoto";
import { unknownBarcode } from "./unknownBarcode";

// In the viewfinder the product stands alone, with a darker shadow (docs/ux/maqueta/fb.js art(id, true)).
const SHADOW = '<ellipse cx="24" cy="41" rx="15" ry="3" fill="#000" opacity=".25"/>';

const sceneOf = (drawing: string): string =>
  `<svg viewBox="0 0 48 48" aria-hidden="true">${SHADOW}${drawing}</svg>`;

// The simulated camera pointed at a product: it reads `code` (its own barcode by default).
export const cameraSample = (product: Product, code?: string): CameraSample => {
  const drawing = drawings[product.id as keyof typeof drawings];
  return { scene: sceneOf(drawing), photo: productPhoto(drawing), code: code ?? product.barcode ?? "" };
};

// A product's own camera: updating its barcode reads a new code; its photo, the product itself. Replaces
// getProductSample of catalog, count, product, receive and sell api.ts.
export const productSample = (product: Product): CameraSample => cameraSample(product, unknownBarcode);

// Scanning reads `product`, or, with ?code=unknown (the «Escaneo» state of the mockup), a code no
// product has. Replaces getScanSample of catalog (p6), count (next uncounted) and sell (p5) api.ts.
export const scanSample = (product: Product): CameraSample =>
  cameraSample(product, devCase("code") === "unknown" ? unknownBarcode : undefined);
