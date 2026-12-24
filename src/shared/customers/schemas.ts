// The contract of Clientes y cuenta corriente (CU-14, RF-CC-01, RF-CC-03, RF-CC-05, RF-CC-06; ADR-0028 §3): what
// the client sends, checked by the server.
import * as v from "valibot";
import { textLimits } from "../bounds/textLimits";
import { idSchema } from "../bounds/idSchema";

const customerIdSchema = v.pipe(idSchema, v.nonEmpty());

// RF-CC-03: the ways a customer pays the account.
export const accountPaymentMethods = ["cash", "mp", "transfer"] as const;

// RF-CC-01: only the name is required; the CUIT only counts with invoice A. The logo is a file already uploaded
// («<hash>.webp», ADR-0026 §6), or null without one.
export const customerSchema = v.object({
  name: v.pipe(v.string(), v.trim(), v.nonEmpty(), v.maxLength(textLimits.customerName)),
  description: v.pipe(v.string(), v.trim(), v.maxLength(textLimits.customerDescription)),
  logo: v.nullable(v.pipe(v.string(), v.regex(/^[0-9a-f]{64}\.webp$/))),
  invoiceType: v.picklist(["A", "B"]),
  cuit: v.nullable(v.pipe(v.string(), v.trim(), v.maxLength(textLimits.cuit))),
  canUseAccount: v.boolean(),
});

// RF-CC-01: a customer's details changed.
export const saveCustomerSchema = v.object({ customerId: customerIdSchema, ...customerSchema.entries });

// RNF-08: «Deshacer» of a new customer takes it away.
export const removeCustomerSchema = v.object({ customerId: customerIdSchema });

// RF-CC-06: no more account sales, or again.
export const blockCustomerSchema = v.object({ customerId: customerIdSchema, isBlocked: v.boolean() });

// RF-CC-03, RF-CC-05: all or part of the debt, in pesos.
export const chargeAccountSchema = v.object({
  customerId: customerIdSchema,
  amount: v.pipe(v.number(), v.gtValue(0), v.maxValue(1e9)),
  method: v.picklist(accountPaymentMethods),
});
