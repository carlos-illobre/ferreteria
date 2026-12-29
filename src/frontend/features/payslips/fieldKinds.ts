// RNF-30: each kind of field: how what is stored is written in it, and what is read from it; undefined when it cannot be used.
import { dayMonthYear } from "@modules/es-ar/shared/dayMonthYear";
import { formatDecimal } from "@modules/es-ar/shared/formatDecimal";
import { typedDay } from "@modules/es-ar/shared/typedDay";
import { typedMonth } from "@modules/es-ar/shared/typedMonth";
import type { FieldKind } from "./datumText";
import { formatCents } from "./formatCents";
import { monthText } from "./monthText";
import { typedHundredths } from "./typedHundredths";

interface Kind {
  write: (value: unknown) => string;
  read: (typed: string) => unknown;
}

const written = (value: unknown): string => String(value);
const hundredths = (typed: string): number | undefined => typedHundredths(typed) ?? undefined;
const readDay = (typed: string): string | undefined => typedDay(typed) ?? undefined;
const readMonth = (typed: string): string | undefined => {
  const month = typedMonth(typed);
  return month?.startsWith("20") ? month : undefined;
};
const notEmpty = (typed: string): string | undefined => (typed === "" ? undefined : typed);

export const fieldKinds: Readonly<Record<FieldKind, Kind>> = {
  percent: { write: (value) => formatDecimal(Number(value) / 100), read: hundredths },
  money: { write: (value) => formatCents(Number(value), { isShort: true }).slice(2), read: hundredths },
  count: { write: written, read: (typed) => (/^\d{1,6}$/.test(typed) ? Number(typed) : undefined) },
  hours: {
    write: (value) => formatDecimal(Number(value)),
    read: (typed) => (/^\d{1,2}(,5)?$/.test(typed) ? Number(typed.replace(",", ".")) : undefined),
  },
  day: { write: (value) => dayMonthYear(String(value)), read: readDay },
  month: { write: (value) => monthText(String(value)), read: readMonth },
  yesNo: {
    write: written,
    read: (typed) =>
      new Map([
        ["true", true],
        ["false", false],
      ]).get(typed),
  },
  pick: { write: written, read: notEmpty },
  text: { write: written, read: notEmpty },
};
