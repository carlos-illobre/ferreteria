// RF-RS-07 RF-RS-09 RF-RS-10 RNF-30: what may be written of a business and of an employee, and nothing else.
import * as v from "valibot";
import { daySchema } from "./amountSchemas";
import { isTaxId } from "./isTaxId";

// Neither control characters nor the ones that hide or turn the text around: a receipt is printed and signed.
const hidden = /[\p{Cc}\p{Cf}]/u;
const text = (most: number): v.GenericSchema<string> =>
  v.pipe(
    v.string(),
    v.trim(),
    v.nonEmpty(),
    v.maxLength(most),
    v.check((words) => !hidden.test(words)),
  );
const dashed = (taxId: string): string => taxId.replace(/^(\d{2})(\d{8})(\d)$/, "$1-$2-$3");
const taxId = v.pipe(v.string(), v.check(isTaxId), v.transform(dashed));
// A person's, not a company's.
const personTaxId = v.pipe(
  taxId,
  v.check((id) => id.startsWith("2")),
);

export const businessSchema = v.strictObject({
  legalName: text(80),
  tradeName: v.nullable(text(50)),
  taxId,
  address: text(120),
});
export type BusinessData = v.InferOutput<typeof businessSchema>;

export const employeeSchema = v.pipe(
  v.strictObject({
    businessId: text(60),
    file: text(12),
    // «Apellido, Nombre».
    name: text(80),
    taxId: personTaxId,
    startedOn: daySchema,
    leftOn: v.nullable(daySchema),
    email: v.nullable(v.pipe(v.string(), v.trim(), v.email(), v.maxLength(120))),
  }),
  v.check(({ startedOn, leftOn }) => leftOn === null || leftOn >= startedOn),
);
export type EmployeeData = v.InferOutput<typeof employeeSchema>;
