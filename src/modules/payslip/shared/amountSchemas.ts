// RNF-30: the numbers, days and months someone may send, each with its limits.
import * as v from "valibot";
import { greatestCents, isDay } from "./factProblems";
import { typedWrong } from "./typedWrong";

const wholeUpTo = (least: number, most: number) =>
  v.pipe(v.number(), v.safeInteger(), v.minValue(least), v.maxValue(most));

// Zero is an answer; what always has to be something is not zero.
export const centsSchema = wholeUpTo(0, greatestCents);
export const someCentsSchema = wholeUpTo(1, greatestCents);
// Hundredths of a percent.
export const rateSchema = wholeUpTo(0, 10_000);
export const countSchema = (most: number): ReturnType<typeof wholeUpTo> => wholeUpTo(1, most);
// Of someone who works or worked, or of a rule: no year one, no year 9999.
const isInReach = (day: string): boolean => day >= "1940" && day < "2100";
export const daySchema = v.pipe(
  v.string(),
  v.maxLength(10),
  v.check((day) => isDay(day) && isInReach(day), typedWrong),
);
export const monthSchema = v.pipe(v.string(), v.regex(/^20\d{2}-(0[1-9]|1[0-2])$/));
