// CU-11: «Contados hoy» lists each product once, with its last count, newest first (as GET /api/count/count does).
import { insertAt } from "@shared/arrays/insertAt";
import type { CountedToday } from "@shared/count/types";
import type { CountBefore } from "./countBefore";

const others = (today: CountedToday[], productId: string): CountedToday[] =>
  today.filter((line) => line.productId !== productId);

const add = (today: CountedToday[], line: CountedToday): CountedToday[] => [
  line,
  ...others(today, line.productId),
];

// «Deshacer»: only its line goes back; what was counted after it stays.
const putBack = (today: CountedToday[], { product, line, under }: CountBefore): CountedToday[] => {
  const rest = others(today, product.id);
  return line ? insertAt(rest, rest.length - under, line) : rest;
};

export const todayLines = { add, putBack };
