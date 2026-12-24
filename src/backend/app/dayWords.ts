// A day as Actividad says it in a sentence, on the shop's calendar (ADR-0023 §5): «3 de enero».
import { businessDay } from "./businessDay";
import { monthName } from "./monthName";

export const dayWords = (instant: Date): string => {
  const day = businessDay(instant);
  return `${Number(day.slice(8, 10))} de ${monthName(day.slice(0, 7))}`;
};
