// RF-RS-07 RF-RS-09 RF-RS-10 RNF-30: what may be written of a business and of an employee, and nothing else.
import * as v from "valibot";
import { daySchema, monthSchema } from "./amountSchemas";
import { isTaxId } from "./isTaxId";
import { shownText as text } from "./shownText";
import { typedWrong } from "./typedWrong";

const dashed = (taxId: string): string => taxId.replace(/^(\d{2})(\d{8})(\d)$/, "$1-$2-$3");
const taxId = v.pipe(v.string(), v.maxLength(13), v.check(isTaxId, typedWrong), v.transform(dashed));
// A person's, not a company's.
const personTaxId = v.pipe(
  taxId,
  v.check((id) => id.startsWith("2"), typedWrong),
);

export const businessSchema = v.strictObject({
  legalName: text(80),
  tradeName: v.nullable(text(50)),
  taxId,
  address: text(120),
  // Where the receipt says it was paid; null, at its address (RF-RS-66).
  paymentPlace: v.nullable(text(80)),
  // The first month whose receipts are made here (RF-RS-30).
  firstMonth: monthSchema,
});
export type BusinessData = v.InferOutput<typeof businessSchema>;

export const emailSchema = v.nullable(v.pipe(v.string(), v.trim(), v.email(), v.maxLength(120)));

export const employeeSchema = v.pipe(
  v.strictObject({
    businessId: text(60),
    file: text(12),
    // «Apellido, Nombre».
    name: text(80),
    taxId: personTaxId,
    startedOn: daySchema,
    leftOn: v.nullable(daySchema),
    email: emailSchema,
  }),
  v.check(({ startedOn, leftOn }) => leftOn === null || leftOn >= startedOn, typedWrong),
);
export type EmployeeData = v.InferOutput<typeof employeeSchema>;
