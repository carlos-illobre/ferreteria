// ADR-0061 §2 §3: what a month is worked out from. Amounts in cents, rates in hundredths of a percent (1 % = 100).
import type { LineKind, PayslipLine } from "./types";

export type LineKindPaid = Extract<LineKind, "taxable" | "nonTaxable">;

// «2026-12»: it compares as text.
export type Month = string;

// A value of the law or of an agreement, with the months it counts for and where it was read (RF-RS-20).
export interface DatedValue {
  from: Month;
  // Null while no end is known.
  until: Month | null;
  value: number;
  source: string;
}

export type ValueId = string;
export type Values = Readonly<Record<ValueId, readonly DatedValue[]>>;

// What happened in the month (RF-RS-13). Extra time in minutes, so half an hour is a whole number.
export interface MonthNews {
  absences: number;
  extraMinutes50: number;
  extraMinutes100: number;
  // Of someone part time, up to the full week: not overtime (LCT art. 92 ter).
  minutesAboveDay: number;
  // Holidays worked, and holidays at home.
  holidays: number;
  holidaysOff: number;
  // Days of vacation, for whose pay the accountant writes the amount (RF-RS-15).
  vacationDays: number;
}

// How a base is measured: by the person's hours a week or as if full time, by the days worked or the whole month, and
// with everything or only what the scale pays.
export interface Measure {
  isFullTime: boolean;
  isWholeMonth: boolean;
  isScale: boolean;
}

// What a percentage does to its base before taking its part.
export interface BaseRules {
  // Taken off first: one by the hours and days worked, the other as it is.
  cut?: { byTime: ValueId; asIs: ValueId; isLessAbsences: boolean };
  // Part time, never less than the scale's pay of a full week (LCT art. 92 ter 4).
  isLeastFullTime?: true;
  // Never worked out on less, nor on more; the most, by the days of a month worked in part.
  floor?: ValueId;
  cap?: ValueId;
  isCapByDays?: boolean;
  // The yearly bonus goes apart: under half of each limit and with half the cut, by the days of its half-year.
  isBonusApart?: boolean;
}

// The ways a line is worked out (ADR-0061 §2).
export type Form =
  // An amount of the month, by the hours a week and the days worked.
  | { type: "monthly"; value: ValueId }
  // An amount for each employee, the same whatever the hours and the days.
  | { type: "flat"; value: ValueId }
  // A rate of the base; plus is an amount on top.
  | { type: "percent"; rate: ValueId; rules?: BaseRules; plus?: ValueId }
  // A rate for each full year.
  | { type: "years"; rate: ValueId }
  // Base × units × part ÷ (whole × divisor), on a whole month's base.
  | {
      type: "units";
      units: keyof MonthNews;
      part: number;
      whole: number;
      divisor: ValueId;
      isFullTime?: true;
    }
  | { type: "part"; whole: number };

// Where the cost of a line goes in the receipt's summary (Decreto 407/2026, Annex I art. 5).
export type CostGroup =
  | "socialSecurity"
  | "health"
  | "union"
  | "pami"
  | "workRisk"
  | "chambers"
  | "laborFund"
  | "lifeInsurance"
  | "other";

export interface Concept {
  id: string;
  kind: LineKind;
  name: string;
  form: Form;
  // The concepts it is worked out on; a monthly amount has none.
  base: readonly string[];
  // It lowers what is paid.
  isLess?: true;
  // Not part of the scale's pay: agreed on top, or by what happened in the month.
  isAboveScale?: true;
  // Paid, but no deduction nor contribution counts it.
  isOutsideDues?: true;
  // The yearly bonus, or its part in a final settlement (SAC).
  isBonus?: true;
  // Lost with more absences than these.
  absencesAllowed?: number;
  // Of a deduction or of what the business pays; without one, it goes to «other».
  group?: CostGroup;
  // A deduction the law orders: it does not count for the 20 % of LCT art. 133.
  isByLaw?: true;
}

export interface Employment {
  // Hours a week; fullWeek is the whole day's.
  hours: number;
  fullWeek: number;
  // Days (ISO): since when the years count, and the first and last day worked, if known.
  seniorityFrom: string;
  startedOn: string;
  leftOn: string | null;
}

export interface MonthFacts {
  month: Month;
  employment: Employment;
  news: MonthNews;
  // How the days of a month worked in part are counted: out of 30, or the calendar's own.
  partialMonth: "thirty" | "calendar";
  concepts: readonly Concept[];
  values: Values;
  // Amounts someone wrote over the ones worked out, by concept, signed as the line is (RF-RS-26).
  corrections?: Readonly<Record<string, number>>;
  // The income tax was written for another pay: it has to be written again (RF-RS-18).
  isTaxAsked?: boolean;
}

export interface WorkedLine extends PayslipLine {
  name: string;
  // Where the amount comes from: base × part ÷ whole (RF-RS-16).
  base: number;
  part: number;
  whole: number;
  // What was worked out: other than the cents only in a corrected line.
  calculated: number;
  // Of the value it used, if any.
  source: string | null;
  group: CostGroup | null;
}

// Why the facts of a month cannot be true, or a value cannot be used.
export type FactProblem =
  | "month"
  | "dates"
  | "leftBeforeStarting"
  | "notEmployed"
  | "hours"
  | "absences"
  | "news"
  | "values"
  | "corrections"
  // One written for a line this person does not have.
  | "amounts"
  | "agreed";

// RF-RS-04: a month with something missing or impossible has no lines, so it can never look like a zero.
export interface NoLines {
  lines: null;
  missing: ValueId[];
  problems: FactProblem[];
}
export type WorkedMonth =
  | {
      lines: WorkedLine[];
      missing: null;
      problems: null;
      warnings: "netBelowZero"[];
      // A base is close to its least or its greatest, so they matter and have to be confirmed (RF-RS-22).
      isNearLimit: boolean;
    }
  | NoLines;
