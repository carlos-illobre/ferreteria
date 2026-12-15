import { dayMonthYear } from "./dayMonthYear";
import { weekdayName } from "./weekdayName";

// «Lun 14/12/2026», as the field under a date says it (docs/ux/maqueta/fb.js FB.dateText).
export const dateText = (iso: string): string => `${weekdayName(iso, true)} ${dayMonthYear(iso)}`;
