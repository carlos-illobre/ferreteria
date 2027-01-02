// The contract of a product's own screen (CU-08, RF-IN-06, RF-IN-07, RF-IN-08, RF-IN-12, RF-PR-02; ADR-0028 §3): what the
// client sends, checked by the server.
import * as v from "valibot";
import { textLimits } from "../bounds/textLimits";
import { idSchema } from "../bounds/idSchema";
import { saleContentMost } from "../sell/saleContentMost";
import { unitSeenSchema } from "../sell/unitSeenSchema";

// RF-IN-06, RF-IN-07: where it is in the shop and its minimum, both optional (null: none).
export const stockPlaceSchema = v.object({
  productId: idSchema,
  location: v.nullable(v.pipe(v.string(), v.trim(), v.maxLength(textLimits.location))),
  minStock: v.nullable(v.pipe(v.number(), v.minValue(0), v.maxValue(999_999))),
  unit: unitSeenSchema,
});

// RF-IN-08, RF-IN-12: units out of the stock, always with a reason: a chip's or the one written for «Otro».
export const writeOffSchema = v.object({
  productId: idSchema,
  quantity: v.pipe(v.number(), v.gtValue(0), v.maxValue(999_999)),
  reason: v.pipe(v.string(), v.trim(), v.nonEmpty(), v.maxLength(textLimits.reason)),
  unit: unitSeenSchema,
});

// RF-PR-02: the % chosen for the product, remembered for its next sale (Productos and the product's screen).
export const markupSchema = v.object({
  productId: idSchema,
  markup: v.pipe(v.number(), v.minValue(0), v.maxValue(10_000)),
});

// RF-VE-18: the unit a product is sold by and how much of it what the list says brings; units (null), always what the list says.
export const saleUnitSchema = v.pipe(
  v.object({
    productId: idSchema,
    unit: v.nullable(v.picklist(["m", "kg", "l"])),
    content: v.nullable(v.pipe(v.number(), v.minValue(0.001), v.maxValue(saleContentMost))),
    // In the same unit, with something in stock or a minimum: whether what it brought was wrong, or it is another quantity now.
    isCorrection: v.optional(v.boolean()),
  }),
  v.check(({ unit, content }) => (unit === null) === (content === null)),
);
