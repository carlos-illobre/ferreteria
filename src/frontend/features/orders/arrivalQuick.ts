import { addDays } from "@lib/ui/Calendar/calendarDates";
import type { QuickDate } from "@lib/ui/Calendar/Calendar";

// The usual days for the goods to arrive (docs/ux/maqueta order.html QUICK); none before tomorrow.
export const arrivalQuick = (today: string): QuickDate[] => [
  { label: "Mañana", date: addDays(today, 1) },
  { label: "En 3 días", date: addDays(today, 3) },
];
