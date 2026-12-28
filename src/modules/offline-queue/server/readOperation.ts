// ADR-0060 §5: what an opened entry says, if it is an operation at all.
import * as v from "valibot";
import { operationSchema } from "../shared/operationSchema";
import type { Operation } from "../shared/types";

// Of no use to any kind, and more than the server could write again.
const maxLevels = 20;

const isShallow = (value: unknown, levels: number): boolean =>
  typeof value !== "object" ||
  value === null ||
  (levels > 0 && Object.values(value).every((each) => isShallow(each, levels - 1)));

const parsed = (text: string): Operation | null => {
  const value: unknown = JSON.parse(text);
  const read = isShallow(value, maxLevels) ? v.safeParse(operationSchema, value) : undefined;
  return read?.success ? read.output : null;
};

export const readOperation = (text: string): Operation | null => {
  try {
    return parsed(text);
  } catch {
    return null;
  }
};
