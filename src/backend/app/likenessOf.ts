// RF-VE-16, RF-CO-10, ADR-0034 §4: products made ready to compare with what a paper says, letting other requests in between.
import { type LikenessIndex, likenessIndex } from "@shared/likeness/likenessIndex";
import { type LikenessProduct, type ReadProduct, readProduct } from "@shared/likeness/readProduct";
import { yieldTurn } from "./auditChainTurn";

const perTurn = 500;

export const likenessOf = async <P extends LikenessProduct>(
  products: readonly P[],
): Promise<LikenessIndex<P>> => {
  const read: ReadProduct<P>[] = [];
  for (let from = 0; from < products.length; from += perTurn) {
    read.push(...products.slice(from, from + perTurn).map(readProduct<P>));
    await yieldTurn();
  }
  return likenessIndex(read);
};
