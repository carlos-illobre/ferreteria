// The contract of Recepción (CU-13, RF-CO-02, RF-CO-04, RF-CO-07, RF-CO-08; ADR-0028 §3): what the client sends,
// checked by the server. Amounts in pesos without VAT; the supplier by its name, one of the list.
import * as v from "valibot";
import { textLimits } from "../bounds/textLimits";
import { boundedText } from "../bounds/boundedText";
import { isoDaySchema } from "@modules/es-ar/shared/isoDaySchema";
import { readingUsedSchema } from "../reading/readingUsedSchema";

const textSchema = boundedText(200);

// A line as confirmed: a product of the supplier's list, or null to make a provisional one from what was read
// (RF-CO-08). How many units a pack brings and what the order said, the server knows by itself.
const receivedLineSchema = v.object({
  productId: v.nullable(textSchema),
  readText: v.pipe(v.string(), v.maxLength(300)),
  provisionalName: v.nullable(v.pipe(v.string(), v.maxLength(300))),
  quantity: v.pipe(v.number(), v.minValue(0), v.maxValue(999_999)),
  price: v.pipe(v.number(), v.minValue(0), v.maxValue(999_999_999)),
});

// RF-CO-04: the invoice that came with the goods, handed to Facturas to be paid.
const handedInvoiceSchema = v.object({
  number: textSchema,
  total: v.pipe(v.number(), v.gtValue(0), v.maxValue(1e9)),
  dueDate: isoDaySchema,
});

// CU-13 step 4: the delivery note checked and confirmed; `reading` is the photo it was read from (null: by hand).
export const saveReceivingSchema = v.object({
  supplier: textSchema,
  number: v.pipe(v.string(), v.trim(), v.maxLength(textLimits.deliveryNote)),
  date: isoDaySchema,
  lines: v.pipe(v.array(receivedLineSchema), v.minLength(1), v.maxLength(200)),
  invoice: v.nullable(handedInvoiceSchema),
  reading: readingUsedSchema,
});

// ADR-0030 §2: the computer asks the user's phone to open its camera for the delivery note, or to close it.
export const askPhotoSchema = v.object({ isOpen: v.boolean() });
