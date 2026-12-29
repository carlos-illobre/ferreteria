// RF-RS-57 RF-RS-58: what has to be added to the agreement's pay to reach the pay agreed, in hand or gross, for a month without
// news. There is no formula apart: it asks calculate, so it can never say something else than the receipt.
import { calculate } from "./calculate";
import { greatestCents } from "./factProblems";
import { fullYears } from "./fullYears";
import type { FactProblem, Month, MonthFacts, MonthNews, ValueId, WorkedMonth } from "./monthTypes";
import { totalsOf } from "./totalsOf";

export interface AgreedPay {
  cents: number;
  // In hand, or before the deductions.
  as: "net" | "gross";
  // The month whose years of seniority count (RF-RS-60): the one it was agreed, so new years are paid on top, as it comes
  // proposed; or this one, so the pay on account takes them in.
  yearsAt: Month;
}

export type AgreedExtra =
  | {
      // The value «agreedExtra»: of a whole month, full time.
      extra: number;
      // What the agreement alone pays, and how far above the agreed pay the result is.
      least: number;
      over: number;
      isBelowScale: boolean;
      // The month without news it was worked out on, with the extra in it.
      usual: MonthFacts;
      missing: null;
    }
  | { extra: null; missing: ValueId[]; problems: FactProblem[] };

export const noNews: MonthNews = {
  ...{
    absences: 0,
    extraMinutes50: 0,
    extraMinutes100: 0,
    minutesAboveDay: 0,
    holidays: 0,
    holidaysOff: 0,
    vacationDays: 0,
  },
};
// Rounding each line can make the total go back some cents when the extra goes up one: it looks this far on each side.
const neighbours = 12;

// A first day that gives, in the month, the years there were in another.
const sinceFor = (since: string, month: Month, yearsAt: Month): string =>
  `${Number(month.slice(0, 4)) - fullYears(since, yearsAt)}-${month.slice(5, 7)}-01`;

// The month as if nothing had happened in it: no news, no corrections and all its days.
const usualMonth = ({ month, employment, concepts, values }: MonthFacts, yearsAt: Month): MonthFacts => ({
  ...{ month, news: noNews, values, partialMonth: "thirty" },
  // What the business pays on top moves neither what is paid nor what is taken off.
  concepts: concepts.filter(({ kind }) => kind !== "employer"),
  employment: {
    ...{ ...employment, startedOn: `${month}-01`, leftOn: null },
    seniorityFrom: sinceFor(employment.seniorityFrom, month, yearsAt),
  },
});

const withExtra = (usual: MonthFacts, extra: number): MonthFacts => {
  const { month, values } = usual;
  const tried = [{ from: month, until: month, value: extra, source: "" }];
  return { ...usual, values: { ...values, agreedExtra: tried } };
};

const isAmount = (cents: number): boolean =>
  Number.isSafeInteger(cents) && cents > 0 && cents <= greatestCents;

type PayFor = (extra: number) => number;

const firstEnough = (payFor: PayFor, cents: number): number => {
  let short = 0;
  let enough = cents;
  while (payFor(enough) < cents) [short, enough] = [enough, enough * 2];
  while (enough - short > 1) {
    const middle = Math.floor((short + enough) / 2);
    if (payFor(middle) < cents) short = middle;
    else enough = middle;
  }
  return enough;
};

// The one that pays the least without falling short.
const closest = (payFor: PayFor, cents: number): number => {
  const enough = firstEnough(payFor, cents);
  return Array.from({ length: 2 * neighbours + 1 }, (_, step) => Math.max(0, enough - neighbours + step))
    .map((extra) => ({ extra, pay: payFor(extra) }))
    .filter(({ pay }) => pay >= cents)
    .reduce((best, one) => (one.pay < best.pay ? one : best)).extra;
};

export const agreedExtra = (facts: MonthFacts, { cents, as, yearsAt }: AgreedPay): AgreedExtra => {
  if (!isAmount(cents)) return { extra: null, missing: [], problems: ["agreed"] };
  const usual = usualMonth(facts, yearsAt);
  const monthWith = (extra: number): WorkedMonth => calculate(withExtra(usual, extra));
  // A pay that cannot be known is taken as enough: if the search ends there, it says why.
  const payFor: PayFor = (extra) => {
    const { lines } = monthWith(extra);
    return lines ? totalsOf(lines)[as] : cents;
  };
  const least = payFor(0);
  const extra = least >= cents ? 0 : closest(payFor, cents);
  const { lines, missing, problems } = monthWith(extra);
  if (!lines) return { extra: null, missing, problems };
  return {
    extra,
    least,
    over: payFor(extra) - cents,
    isBelowScale: least > cents,
    usual: withExtra(usual, extra),
    missing: null,
  };
};
