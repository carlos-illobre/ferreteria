// RF-LP-21 ADR-0067 §5: an answer that does not fit what the sheet and the list in force say: a finger may have slipped, so it is asked once more.
import type { Choice, Product, Ruling } from "./causeTypes";
import type { Settling } from "./settling";

// Said twice, one after the other, it is so. ruling: the last one of its question.
export const isInsisted = ({ rulings }: Settling, { key, choice }: Ruling): boolean => {
  const [, before] = rulings.filter((one) => one.key === key).reverse();
  return before !== undefined && JSON.stringify(before.choice) === JSON.stringify(choice);
};

const farOf = (priceE4: number, beforeE4: number): number => Math.abs(Math.log(priceE4 / beforeE4));

const isFarther = (settling: Settling, product: Product, saidE4: number): boolean => {
  const beforeE4 = settling.before.get(product.code)?.priceE4 ?? 0;
  const readE4 = product.listPriceE4;
  return beforeE4 > 0 && readE4 > 0 && farOf(saidE4, beforeE4) > farOf(readE4, beforeE4);
};

export interface Told {
  choice: Choice;
  product: Product;
  // The product with what was chosen.
  said: Product;
  // As the other reading has it.
  other: Product | undefined;
}

// A cell of a column no reading took the price from, or a price farther from the one of before than what raised the question. The same amount is
// no doubt.
export const isSlip = (settling: Settling, { choice, product, said, other }: Told): boolean => {
  if (choice.kind !== "cell" || said.listPriceE4 === product.listPriceE4) return false;
  const own = [product, other].flatMap((one) => one?.place?.price?.cells ?? []);
  return (
    isFarther(settling, product, said.listPriceE4) || !own.some(({ column }) => column === choice.column)
  );
};
