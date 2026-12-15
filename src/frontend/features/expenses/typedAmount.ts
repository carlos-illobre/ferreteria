import { formatThousands } from "@lib/format/formatThousands";

// The amount keeps its thousands dots while it is typed: «24600» → «24.600».
export const typedAmount = (typed: string): string => {
  const digits = typed.replace(/\D/g, "");
  return digits ? formatThousands(Number(digits)) : "";
};
