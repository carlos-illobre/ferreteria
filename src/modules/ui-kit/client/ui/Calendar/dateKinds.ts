// docs/ux/lineamientos.md «Fechas», RF-GE-16: a day or a month in a box: how it is read, written and said to be wrong.
import { dateText } from "@modules/es-ar/shared/dateText";
import { dayMonthYear } from "@modules/es-ar/shared/dayMonthYear";
import { typedDay } from "@modules/es-ar/shared/typedDay";
import { typedMonth } from "@modules/es-ar/shared/typedMonth";
import { type DateRange, isInRange, monthOf, MONTHS } from "./calendarDates";

export type DateKind = "day" | "month";

interface Kind {
  placeholder: string;
  read: (typed: string) => string | null;
  write: (iso: string) => string;
  // Out of the box, when it always has one: «Jue 10/12/2026», «Diciembre 2026».
  idle: (iso: string) => string;
  unread: string;
  the: string;
}

export const dateKinds: Readonly<Record<DateKind, Kind>> = {
  day: {
    placeholder: "dd/mm/aaaa",
    read: typedDay,
    write: dayMonthYear,
    idle: dateText,
    unread: "Esa fecha no se entiende: escribila 12/12/2026.",
    the: "el ",
  },
  month: {
    placeholder: "mm/aaaa",
    read: typedMonth,
    write: (iso) => `${iso.slice(5, 7)}/${iso.slice(0, 4)}`,
    idle: (iso) => `${MONTHS[monthOf(iso).month]} ${iso.slice(0, 4)}`,
    unread: "Ese mes no se entiende: escribilo 12/2026.",
    the: "",
  },
};

// What is typed, when it can be chosen; else null.
export const chosenDate = (kind: DateKind, typed: string, range: DateRange): string | null => {
  const iso = dateKinds[kind].read(typed);
  return iso !== null && isInRange(iso, range) ? iso : null;
};

// Why a day or a month cannot be chosen; null when it can.
export const rangeProblem = (kind: DateKind, iso: string, { min, max }: DateRange): string | null => {
  const { write, the } = dateKinds[kind];
  if (min && iso < min) return `Tiene que ser desde ${the}${write(min)}.`;
  return max && iso > max ? `Tiene que ser hasta ${the}${write(max)}.` : null;
};

// What is wrong with it; null when nothing is, or nothing is typed.
export const dateProblem = (kind: DateKind, typed: string, range: DateRange): string | null => {
  if (!typed.trim()) return null;
  const { read, unread } = dateKinds[kind];
  const iso = read(typed);
  return iso === null ? unread : rangeProblem(kind, iso, range);
};
