// RNF-30: each kind of field: how what is stored is written in it, and what is read from it; undefined when it cannot be used.
import { dayMonthYear } from "@modules/es-ar/shared/dayMonthYear";
import { formatDecimal } from "@modules/es-ar/shared/formatDecimal";
import { isDay } from "@modules/payslip/shared/factProblems";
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
// Typed as everybody writes them: «01/12/2021», «04/2027».
const readDay = (typed: string): string | undefined => {
  const day = typed.split("/").toReversed().join("-");
  return typed.includes("/") && isDay(day) ? day : undefined;
};
const readMonth = (typed: string): string | undefined =>
  /^(0[1-9]|1[0-2])\/20\d{2}$/.test(typed) ? `${typed.slice(3)}-${typed.slice(0, 2)}` : undefined;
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
