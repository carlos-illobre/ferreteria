// ADR-0035: a product's barcode and photo use the device's camera, so there is no sample; mocks mode puts
// mocks/productSample.ts in its place.
import type { Product } from "@shared/sell/types";
import type { CameraSample } from "./CameraSample";

export const productSample: (product: Product) => CameraSample | null = () => null;
