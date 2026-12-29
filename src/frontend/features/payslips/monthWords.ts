// A month in words: «2026-12» → «diciembre de 2026».
import { dateOf } from "@modules/es-ar/shared/dateOf";

const names = new Intl.DateTimeFormat("es-AR", { month: "long", timeZone: "UTC" });

export const monthWords = (month: string): string =>
  `${names.format(dateOf(`${month}-01`))} de ${month.slice(0, 4)}`;
