// The contract of Ventas del día y caja (CU-10, RF-VE-05, RF-VE-08, RF-VE-09, RF-VE-13; ADR-0028 §3): what the
// client sends, checked by the server. Amounts in pesos.
import * as v from "valibot";
import { typedText } from "@modules/request-guard/shared/typedText";
import { boundedText } from "../bounds/boundedText";
import { idSchema } from "../bounds/idSchema";
import { isoDaySchema } from "@modules/es-ar/shared/isoDaySchema";
import { accountPaymentMethods } from "../customers/schemas";
import { readingLimits } from "../reading/readingLimits";
import { readingUsedSchema } from "../reading/readingUsedSchema";
import { paymentMethodIds } from "../sell/schemas";
import { unitSeenSchema } from "../sell/unitSeenSchema";

const nonEmptyId = v.pipe(idSchema, v.nonEmpty());
const reasonSchema = v.pipe(v.string(), v.trim(), v.nonEmpty(), v.maxLength(500));
const amountSchema = v.pipe(v.number(), v.minValue(0), v.maxValue(1e9));
// RF-VE-07: decimals for fractional products, in thousandths at most (quantity_milli).
const quantitySchema = v.pipe(v.number(), v.minValue(0.001), v.maxValue(1e6));

// RF-VE-08: what the window said is given back of a purchase on account, by means; if it is no longer that, nothing is done.
const moneyBackSchema = v.optional(
  v.pipe(
    v.array(v.object({ method: v.picklist(accountPaymentMethods), amount: amountSchema })),
    v.maxLength(100),
  ),
  [],
);

// RF-VE-08: the whole sale is voided, with its reason.
export const voidSaleSchema = v.object({
  saleId: nonEmptyId,
  reason: reasonSchema,
  moneyBack: moneyBackSchema,
  // Of a paper sale, on a later day than its own: whether its money was given back. null: the window did not ask; of one it had to,
  // nothing is done. Without it, an app from before that never asked: it was.
  isMoneyBack: v.optional(v.nullable(v.boolean())),
});

// RF-VE-08: some products come back, each line with how much of it.
export const returnSaleSchema = v.object({
  saleId: nonEmptyId,
  reason: reasonSchema,
  moneyBack: moneyBackSchema,
  lines: v.pipe(
    v.array(v.object({ lineId: nonEmptyId, quantity: quantitySchema })),
    v.minLength(1),
    v.maxLength(500),
    // Each line once.
    v.check((lines) => new Set(lines.map(({ lineId }) => lineId)).size === lines.length),
  ),
});

// RF-VE-13: the cash register of a day opens at the time given («08:30»), with the change in the drawer.
export const openCashSchema = v.object({
  day: isoDaySchema,
  time: v.pipe(v.string(), v.regex(/^([01]\d|2[0-3]):[0-5]\d$/, typedText)),
  change: amountSchema,
});

// RF-VE-13: the change of a cash register that opened by itself, as it really was.
export const changeOpeningSchema = v.object({ day: isoDaySchema, change: amountSchema });

// RF-VE-09: what was counted in each method; the server compares it with what it expects.
export const closeCashSchema = v.object({
  day: isoDaySchema,
  counted: v.pipe(
    v.array(v.object({ paymentMethod: v.picklist(paymentMethodIds), amount: amountSchema })),
    v.maxLength(paymentMethodIds.length),
  ),
});

// RNF-08: «Deshacer» of a close leaves the cash register open again.
export const reopenCashSchema = v.object({ day: isoDaySchema });

const paperLineSchema = v.object({
  productId: nonEmptyId,
  quantity: quantitySchema,
  // RF-VE-05: the unit price noted on paper is kept.
  price: v.pipe(amountSchema, v.gtValue(0)),
  unit: unitSeenSchema,
  // RF-VE-17: how the product was written on the page, and whether a person picked or confirmed the one it goes with. Without it (typed by
  // hand, or it holds the customer's name), nothing is remembered.
  noted: v.optional(v.nullable(v.object({ text: boundedText(readingLimits.name), isPicked: v.boolean() }))),
});

const paperSaleSchema = v.object({
  lines: v.pipe(v.array(paperLineSchema), v.minLength(1), v.maxLength(100)),
  paymentMethod: v.picklist(paymentMethodIds),
  invoiceType: v.picklist(["A", "B"]),
  customerId: v.nullable(nonEmptyId),
});

// RF-VE-05: the paper sales of one day, and the reading of the notebook page they came from (if any).
export const paperSalesSchema = v.object({
  day: isoDaySchema,
  sales: v.pipe(v.array(paperSaleSchema), v.minLength(1), v.maxLength(200)),
  reading: readingUsedSchema,
});
