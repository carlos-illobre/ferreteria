// ADR-0060 §5: what an opened entry says, if it is an operation at all.
import * as v from "valibot";
import { operationSchema } from "../shared/operationSchema";
import type { Operation } from "../shared/types";

export const readOperation = (text: string): Operation | null => {
  try {
    const read = v.safeParse(operationSchema, JSON.parse(text));
    return read.success ? read.output : null;
  } catch {
    return null;
  }
};
