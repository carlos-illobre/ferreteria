// RNF-30: what came, as its schema takes it, or a refusal that does not say the value.
import * as v from "valibot";
import { payslipRefusals } from "./payslipRefusals";

export const checked = <T extends v.GenericSchema>(schema: T, value: unknown): v.InferOutput<T> => {
  const { success, output } = v.safeParse(schema, value);
  if (!success) throw payslipRefusals.invalid();
  return output;
};
