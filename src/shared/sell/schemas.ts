// The contract of Vender (CU-09, CU-07, RF-VE-02..07, RF-PR-05, RF-PR-13; ADR-0028 §3): what the client sends,
// checked by the server.
import * as v from "valibot";
import { idSchema } from "../bounds/idSchema";
import { unitSeenSchema } from "./unitSeenSchema";

// An amount in pesos the *_e4 columns keep as a safe integer (ADR-0023).
export const amountSchema = v.pipe(v.number(), v.minValue(0), v.maxValue(1e9));
const percentSchema = v.pipe(v.number(), v.minValue(0), v.maxValue(10_000));

// A line as the device priced it: its intent (quantity, markup or price by hand, the supplier's discount)
// and the unit price it showed, which the server checks against its own (RF-PR-13).
const chargeLineSchema = v.object({
  productId: idSchema,
  // RF-VE-07: decimals for fractional products, in thousandths at most (quantity_milli).
  quantity: v.pipe(v.number(), v.minValue(0.001), v.maxValue(1e6)),
  markup: v.nullable(percentSchema),
  manualPrice: v.nullable(v.pipe(amountSchema, v.gtValue(0))),
  supplierDiscount: v.nullable(v.pipe(v.number(), v.minValue(0), v.maxValue(100))),
  unitPrice: amountSchema,
  unit: unitSeenSchema,
});

// RF-VE-04: the six payment methods, in the order of their surcharges in Administración (pay0..pay5).
export const paymentMethodIds = ["cash", "mp", "transfer", "debit", "credit", "account"] as const;

const linesSchema = v.pipe(v.array(chargeLineSchema), v.minLength(1), v.maxLength(500));

// RF-PR-13: the lines about to be charged; the server answers the prices that changed.
export const checkPricesSchema = v.object({ lines: linesSchema });

// CU-09 step 5: charge the sale with one payment method (RF-VE-04) and its invoice (RF-VE-03).
export const chargeSaleSchema = v.object({
  lines: linesSchema,
  paymentMethod: v.picklist(paymentMethodIds),
  invoiceType: v.picklist(["A", "B"]),
  // null: «Cliente de mostrador» (RF-VE-03).
  customerId: v.nullable(idSchema),
  // RF-PR-13: the server's signed approval of these prices, from checkPrices; without it, a price that changed
  // since then charges nothing.
  approval: v.optional(v.pipe(v.string(), v.maxLength(20_000))),
});
