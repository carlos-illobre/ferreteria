// RF-CO-08, CU-13: the product whose words are most like a line read from a delivery note, and how much; null when it has none of them.
import { wordNearness } from "./wordNearness";

export const closestProduct = <P extends { searchText: string }>(
  products: P[],
  text: string,
): { product: P; score: number } | null => {
  const nearness = wordNearness(text);
  const scored = products.map((product) => ({ product, score: nearness(product) }));
  return scored.reduce<{ product: P; score: number } | null>(
    (one, other) => (other.score > (one?.score ?? 0) ? other : one),
    null,
  );
};
