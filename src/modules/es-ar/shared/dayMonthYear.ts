// An ISO day as dd/mm/yyyy.
import { dayMonth } from "./dayMonth";

// «2026-12-09» → «09/12/2026».
export const dayMonthYear = (iso: string): string => `${dayMonth(iso)}/${iso.slice(0, 4)}`;
