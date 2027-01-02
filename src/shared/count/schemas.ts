// The contract of Inventario (CU-11, RF-IN-04; ADR-0028 §3): what the client sends, checked by the server.
import * as v from "valibot";
import { idSchema } from "../bounds/idSchema";
import { unitSeenSchema } from "../sell/unitSeenSchema";

// RF-IN-04: what was counted of a product, in its unit; the keypad types up to six characters («84,5»).
export const saveCountSchema = v.object({
  productId: idSchema,
  quantity: v.pipe(v.number(), v.minValue(0), v.maxValue(999_999)),
  unit: unitSeenSchema,
});
