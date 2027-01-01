// CU-10 RF-VE-12: the day the screen shows, as its button says it: «Hoy · jue 10/12», or «Miércoles 09/12».
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import { weekdayName } from "@modules/es-ar/shared/weekdayName";
import type { SalesDay } from "@shared/sales/types";

export const shownDayText = ({ date, pastLabel }: Pick<SalesDay, "date" | "pastLabel">): string =>
  pastLabel ?? `Hoy · ${weekdayName(date, true).toLowerCase()} ${dayMonth(date)}`;
