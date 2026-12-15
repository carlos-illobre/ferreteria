import { formatThousands } from "./formatThousands";
import { parseMoney } from "./parseMoney";

// The amount keeps its thousands dots while it is typed: «24600» → «24.600» (was
// features/expenses/typedAmount.ts).
export const typedPesos = (typed: string): string => {
  const value = parseMoney(typed);
  return value === null ? "" : formatThousands(value);
};
