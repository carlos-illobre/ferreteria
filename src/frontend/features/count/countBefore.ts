// CU-11 RNF-08: a product as it was before counting it: what «Deshacer» puts back.
import type { CountedToday, CountFacts } from "@shared/count/types";
import type { Product } from "@shared/sell/types";
import type { Count } from "./createCount";
import type { SavedCount } from "./savedText";

export interface CountBefore {
  product: Product;
  facts: CountFacts;
  // Its line in «Contados hoy», if it had one, and how many were under it.
  line: CountedToday | undefined;
  under: number;
  saved: SavedCount | null;
}

const never: CountFacts = { sold: 0, countedAt: null };

// Counted again before the last count was sent, it goes back to before both: the server knows neither.
export const countBefore = (store: Count, product: Product): CountBefore => {
  const unsent = store.unsent.value[product.id];
  if (unsent) return unsent.before;
  const today = store.today.value;
  const at = today.findIndex(({ productId }) => productId === product.id);
  return {
    product,
    facts: store.facts.value[product.id] ?? never,
    line: today[at],
    under: today.length - at - 1,
    saved: store.saved.value,
  };
};
