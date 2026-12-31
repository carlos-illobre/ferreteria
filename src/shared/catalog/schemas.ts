// The contract of Productos (CU-06, RF-VE-10, RF-IN-11, RF-US-04, RF-US-06; ADR-0028 §3): what the client sends, checked
// by the server.
import * as v from "valibot";
import { textLimits } from "../bounds/textLimits";
import { idSchema } from "../bounds/idSchema";

// A code as the camera reads it: EAN-13 most of the time, other symbologies too (ADR-0035).
const barcodeSchema = v.pipe(v.string(), v.trim(), v.nonEmpty(), v.maxLength(textLimits.barcode));
// A file uploaded first (POST /api/catalog/photo), named by the server: the hash of a WebP.
const webpNameSchema = v.pipe(v.string(), v.regex(/^[0-9a-f]{64}\.webp$/));

// RF-VE-10: the code stays with the product for good; null takes the associated one away («Deshacer»).
export const saveBarcodeSchema = v.object({ productId: idSchema, barcode: v.nullable(barcodeSchema) });

// RF-VE-10: one code of the product, taken off, or put back («Deshacer»).
export const removeBarcodeSchema = v.object({
  productId: idSchema,
  code: barcodeSchema,
  isRemoved: v.boolean(),
});

// RF-IN-11, ADR-0026 §1: the photo and its thumbnail; null leaves the product without photo («Deshacer»).
export const savePhotoSchema = v.object({
  productId: idSchema,
  files: v.nullable(v.object({ photo: webpNameSchema, thumb: webpNameSchema })),
});

// RF-US-06: a code the phone read, for the screen open on the computer.
export const forwardScanSchema = v.object({ code: barcodeSchema });

// RF-US-06: the computer waits for the phone's scan (its camera opens) or stops waiting (it closes).
export const askPhoneScanSchema = v.object({ isOpen: v.boolean() });

// RF-IN-11, RF-US-04: the computer asks the phone for a product's photo; without a product, that ask ends (its camera
// closes). `id` is the ask's own: a photo that comes for another one is not taken.
export const askProductPhotoSchema = v.object({ id: idSchema, productId: v.nullable(idSchema) });

// RF-IN-11, RF-US-04: the photo the phone took for that ask, already uploaded; null: its camera was closed without one.
export const forwardProductPhotoSchema = v.object({ id: idSchema, file: v.nullable(webpNameSchema) });
