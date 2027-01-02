// RF-VE-20: who sold that day, by name; none while it was not more than one person, so the screen does not repeat one name.
import type { DaySale, Seller } from "@shared/sales/types";

export const daySellers = (sales: DaySale[]): Seller[] => {
  // A voided one sold nothing, as in Reportes.
  const sellers = new Map(
    sales.flatMap(({ seller, voidNote }) => (seller && !voidNote ? [[seller.id, seller]] : [])),
  );
  if (sellers.size < 2) return [];
  return [...sellers.values()].sort((a, b) => a.name.localeCompare(b.name, "es"));
};
