// The Spanish weekday name of an ISO day.
import { dateOf } from "./dateOf";

const NAMES = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"] as const;
const SHORT = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"] as const;

// What getUTCDay returns, Sunday first.
type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

// «2026-12-10» → «Jueves» («Jue» when short). features/sales/dayLabel.ts is `${weekdayName(day)}
// ${dayMonth(day)}`.
export const weekdayName = (iso: string, isShort = false): string =>
  (isShort ? SHORT : NAMES)[dateOf(iso).getUTCDay() as Weekday];
