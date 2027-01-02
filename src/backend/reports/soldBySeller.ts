// RF-RE-06: what each person sold in a period, the one who sold the most first, and what nobody knows who sold. Null while
// not more than one sold. A return and a void count against who sold: both are out of these sales already.
import { groupBy } from "@shared/arrays/groupBy";
import { sumBy } from "@shared/arrays/sumBy";
import type { SalesBySeller, SellerSales } from "@shared/reports/types";
import type { CostBySeller } from "./db/costOfRange";
import type { RangeSales } from "./db/salesOfRange";

interface Sold {
  sales: RangeSales[];
  cost: CostBySeller;
  nameOf: (id: string) => string;
}

const amountOf = (sales: RangeSales[]): number => Math.round(sumBy(sales, ({ cents }) => cents) / 100);

export const soldBySeller = ({ sales, cost, nameOf }: Sold): SalesBySeller | null => {
  const bySeller = groupBy(sales, ({ chargedBy }) => chargedBy);
  const sellers = [...bySeller].flatMap(([id, own]): SellerSales[] => {
    if (id === null) return [];
    const spent = Number(cost.get(id));
    const profit = Math.round((sumBy(own, ({ cents }) => cents) * 100 - spent) / 10_000);
    return [{ id, name: nameOf(id), amount: amountOf(own), count: sumBy(own, ({ count }) => count), profit }];
  });
  if (sellers.length < 2) return null;
  const inOrder = sellers.sort((a, b) => b.amount - a.amount || a.name.localeCompare(b.name, "es"));
  return { sellers: inOrder, unknown: amountOf(bySeller.get(null) ?? []) };
};
