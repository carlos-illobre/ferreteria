// RF-CO-05: the discounts of an order or a line in their two columns: the single one they are worth, which every query of a
// product's discount reads, and, with more than one, each of them. They are read back only while both say the same: a
// version of before the chains, put back for a while, changes the single one alone, and then that one rules.
import * as v from "valibot";
import { chainE2, type DiscountChain, singleChain, WHOLE_E2 } from "@shared/orders/discountChain";

const chainSchema = v.pipe(
  v.string(),
  v.parseJson(),
  v.array(v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(WHOLE_E2))),
);

export interface ChainColumns {
  discount_e2: number;
  discount_chain: string | null;
}

export const chainColumns = (chain: DiscountChain): ChainColumns => ({
  discount_e2: chainE2(chain),
  discount_chain: chain.length > 1 ? JSON.stringify(chain) : null,
});

export const storedChain = ({ discount_e2, discount_chain }: ChainColumns): DiscountChain => {
  const stored = v.safeParse(chainSchema, discount_chain);
  return stored.success && chainE2(stored.output) === discount_e2 ? stored.output : singleChain(discount_e2);
};

// A line's own, or null: it takes the order's.
export type LineChainColumns = { [Column in keyof ChainColumns]: ChainColumns[Column] | null };

export const lineChainColumns = (chain: DiscountChain | null): LineChainColumns =>
  chain ? chainColumns(chain) : { discount_e2: null, discount_chain: null };

export const storedLineChain = (line: LineChainColumns): DiscountChain | null =>
  line.discount_e2 === null
    ? null
    : storedChain({ discount_e2: line.discount_e2, discount_chain: line.discount_chain });
