// A month's name as a receipt and its history say it: «2026-12» → «diciembre».
import type { Month } from "./monthTypes";

const names = [
  ...["enero", "febrero", "marzo", "abril", "mayo", "junio"],
  ...["julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"],
];

export const monthName = (month: Month): string => String(names[Number(month.slice(5, 7)) - 1]);
