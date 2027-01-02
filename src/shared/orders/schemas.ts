// The contract of Pedidos (CU-12, RF-CO-01, RF-CO-05, RF-CO-06; ADR-0028 §3): what the client sends, checked by the
// server.
import * as v from "valibot";
import { idSchema } from "../bounds/idSchema";
import { isoDaySchema } from "@modules/es-ar/shared/isoDaySchema";
import { chainMaxSteps, WHOLE_E2 } from "./discountChain";
import type { OrderStatus } from "./types";

// An order by its correlative number, as the screens say it («P-0045»).
export const orderIdSchema = v.pipe(v.string(), v.regex(/^P-\d{4,9}$/));
// RF-CO-05: a percentage off the list price.
const discountSchema = v.pipe(v.number(), v.minValue(0), v.maxValue(100));
// RF-CO-05: several, one over what the one before left, in hundredths of a percent; an old order may have a single 100 %.
const chainSchema = v.pipe(
  v.array(v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(WHOLE_E2))),
  v.maxLength(chainMaxSteps),
  v.check((chain) => chain.length === 1 || chain.every((step) => step < WHOLE_E2)),
);
// Thousandths of the unit at most (quantity_milli, ADR-0023).
const quantitySchema = v.pipe(v.number(), v.minValue(0.001), v.maxValue(1_000_000));

const lineSchema = v.object({
  productId: v.pipe(idSchema, v.nonEmpty()),
  quantity: quantitySchema,
  // RF-CO-05: its own discount; null takes the order's.
  discount: v.nullable(discountSchema),
  // They rule over the single one; a screen from before them sends only that one.
  discounts: v.optional(v.nullable(chainSchema)),
});

// CU-12: the supplier's draft, or a new one.
export const newOrderSchema = v.object({ supplier: v.pipe(v.string(), v.nonEmpty(), v.maxLength(200)) });

// RF-LP-15: a product of the catalog, to its supplier's draft.
export const addToDraftSchema = v.object({ productId: v.pipe(idSchema, v.nonEmpty()) });

// CU-12: what a draft holds while it is put together; a product is in it once.
export const saveDraftSchema = v.object({
  orderId: orderIdSchema,
  discount: discountSchema,
  discounts: v.optional(chainSchema),
  expectedOn: v.nullable(isoDaySchema),
  lines: v.pipe(
    v.array(lineSchema),
    v.maxLength(500),
    v.check((lines) => new Set(lines.map(({ productId }) => productId)).size === lines.length),
  ),
});

// RF-CO-05: the discounts of an order already sent, and each product's own (null takes the order's).
export const correctDiscountsSchema = v.object({
  orderId: orderIdSchema,
  discounts: chainSchema,
  lines: v.pipe(
    v.array(v.object({ productId: v.pipe(idSchema, v.nonEmpty()), discounts: v.nullable(chainSchema) })),
    v.maxLength(500),
  ),
});

// RF-CO-01: marked as sent, with the day the goods are expected.
export const sendOrderSchema = v.object({ orderId: orderIdSchema, expectedOn: v.nullable(isoDaySchema) });

// RF-CO-06: the other changes of state: cancelled while it is a draft or awaited, and their «Deshacer»
// (back from cancelled; back to draft once sent). Receiving is Recepción's (CU-13).
const statusMoves: Partial<Record<OrderStatus, OrderStatus[]>> = {
  draft: ["cancelled"],
  sent: ["cancelled", "draft"],
  partial: ["cancelled"],
  cancelled: ["draft", "sent", "partial"],
};
const statusSchema = v.picklist(["draft", "sent", "partial", "received", "cancelled"]);

export const saveStatusSchema = v.pipe(
  v.object({ orderId: orderIdSchema, from: statusSchema, to: statusSchema }),
  v.check(({ from, to }) => statusMoves[from]?.includes(to) ?? false),
);

// The «Deshacer» of a draft just started from «Para pedir».
export const deleteOrderSchema = v.object({ orderId: orderIdSchema });
