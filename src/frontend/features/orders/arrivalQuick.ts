// CU-12
// The one day the goods usually arrive; any other is chosen in the calendar.
import type { QuickDate } from "@modules/ui-kit/client/ui/Calendar/Calendar";
import { addDays } from "@modules/es-ar/shared/addDays";

export const arrivalQuick = (today: string): QuickDate[] => [{ label: "Mañana", date: addDays(today, 1) }];
