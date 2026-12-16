// An ISO day as the date field shows it.
import { dayMonthYear } from "./dayMonthYear";
import { weekdayName } from "./weekdayName";

// «Lun 14/12/2026», as the field under a date says it.
export const dateText = (iso: string): string => `${weekdayName(iso, true)} ${dayMonthYear(iso)}`;
