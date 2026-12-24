// A day as Actividad says it in a sentence, on the shop's calendar (ADR-0023 §5): «3 de enero», and with its year when
// it is not now's («5 de marzo de 2024»: with years kept there are many «5 de marzo», S4 UI-14).
import { businessDay } from "./businessDay";
import { monthName } from "./monthName";

export const dayWords = (instant: Date, now: Date): string => {
  const day = businessDay(instant);
  const words = `${Number(day.slice(8, 10))} de ${monthName(day.slice(0, 7))}`;
  return day.slice(0, 4) === businessDay(now).slice(0, 4) ? words : `${words} de ${day.slice(0, 4)}`;
};
