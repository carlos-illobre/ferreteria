// CU-14, RF-CC-02: when a customer last bought, as the list of customers says it: «Hoy», «Ayer», «Hace 3 días»,
// «Hace 2 meses» from sixty days on, or that it never bought.
import { daysBetween } from "@modules/es-ar/shared/daysBetween";

const monthsText = (days: number): string => `Hace ${Math.floor(days / 30)} meses`;

export const lastPurchaseText = (day: string | null, today: string): string => {
  if (day === null) return "Todavía no compró";
  const days = daysBetween(day, today);
  if (days === 0) return "Hoy";
  if (days === 1) return "Ayer";
  return days < 60 ? `Hace ${days} días` : monthsText(days);
};
