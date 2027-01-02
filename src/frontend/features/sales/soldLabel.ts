// RF-VE-20: what the day's total is: everybody's, or of the person chosen.
import type { Sales } from "./createSales";

export const soldLabel = ({ day, seller }: Pick<Sales, "day" | "seller">): string => {
  if (seller.value) return `Vendió ${seller.value.name}`;
  return day.value.pastLabel ? "Vendido" : "Vendido hoy";
};
