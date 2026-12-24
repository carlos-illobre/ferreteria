// CU-12
// The usual days for the goods to arrive; none before tomorrow.
import type { QuickDate } from "@modules/ui-kit/client/ui/Calendar/Calendar";
import { addDays } from "@modules/es-ar/shared/addDays";

export const arrivalQuick = (today: string): QuickDate[] => [
  { label: "Mañana", date: addDays(today, 1) },
  { label: "En 3 días", date: addDays(today, 3) },
];
