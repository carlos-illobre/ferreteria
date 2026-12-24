// The contract of Costos fijos (CU-15, RF-RE-03, ADR-0028 §3): what the client sends, checked by the server.
import * as v from "valibot";
import { textLimits } from "../bounds/textLimits";
import { boundedText } from "../bounds/boundedText";
import { idSchema } from "../bounds/idSchema";
import { isoDaySchema } from "@modules/es-ar/shared/isoDaySchema";
import { readingUsedSchema } from "../reading/readingUsedSchema";

const textSchema = boundedText(200);

// RF-RE-03: a fixed cost paid on paidOn, in one of Administración's categories; amounts in pesos. A recurring
// one is created again each month to be confirmed. receiptName: the receipt read to fill it, if any.
export const addCostSchema = v.object({
  category: textSchema,
  name: boundedText(textLimits.costName),
  paidOn: isoDaySchema,
  amount: v.pipe(v.number(), v.gtValue(0), v.maxValue(1e9)),
  isRecurring: v.boolean(),
  receiptName: v.nullable(v.pipe(v.string(), v.maxLength(255))),
  reading: readingUsedSchema,
});

// RF-RE-03: a recurring cost of this month confirmed with one tap, paid today with its proposed amount.
export const confirmCostSchema = v.object({ costId: v.pipe(idSchema, v.nonEmpty()) });
