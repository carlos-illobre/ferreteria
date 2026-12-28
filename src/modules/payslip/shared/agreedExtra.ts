// RF-RS-57 RF-RS-58: what has to be added to the agreement's pay to reach the pay agreed, in hand or gross, for a month without
// news. There is no formula apart: it asks calculate, so it can never say something else than the receipt.
import { calculate } from "./calculate";
import type { MonthFacts, MonthNews, ValueId, WorkedMonth } from "./monthTypes";
import { totalsOf } from "./totalsOf";

export interface AgreedPay {
  cents: number;
  // In hand, or before the deductions.
  as: "net" | "gross";
}

export type AgreedExtra =
  | {
      // The value «agreedExtra»: of a whole month, full time.
      extra: number;
      // What the agreement alone pays, and how far above the agreed pay the result is.
      least: number;
      over: number;
      isBelowScale: boolean;
      missing: null;
    }
  | { extra: null; missing: ValueId[] };

const noNews: MonthNews = { absences: 0, extraMinutes50: 0, extraMinutes100: 0, holidays: 0 };
// Rounding each line can make the total go back some cents when the extra goes up one: it looks this far on each side.
const neighbours = 12;

// The month as if nothing had happened in it, with an extra to try.
const usualMonth = (facts: MonthFacts, extra: number): MonthFacts => {
  const { month, employment, concepts, values } = facts;
  const tried = [{ from: month, until: month, value: extra, source: "" }];
  return {
    ...{ month, concepts, news: noNews, values: { ...values, agreedExtra: tried } },
    employment: { ...employment, startedOn: `${month}-01`, leftOn: null },
  };
};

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

export const agreedExtra = (facts: MonthFacts, { cents, as }: AgreedPay): AgreedExtra => {
  const monthWith = (extra: number): WorkedMonth => calculate(usualMonth(facts, extra));
  // A pay that cannot be known is taken as enough: if the search ends there, it says what is missing.
  const payFor: PayFor = (extra) => {
    const { lines } = monthWith(extra);
    return lines ? totalsOf(lines)[as] : cents;
  };
  const least = payFor(0);
  const extra = least >= cents ? 0 : closest(payFor, cents);
  const { missing } = monthWith(extra);
  if (missing) return { extra: null, missing };
  return { extra, least, over: payFor(extra) - cents, isBelowScale: least > cents, missing: null };
};
