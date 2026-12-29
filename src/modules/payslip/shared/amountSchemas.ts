// RNF-30: the numbers, days and months someone may send, each with its limits.
import * as v from "valibot";
import { greatestCents, isDay } from "./factProblems";

const wholeUpTo = (least: number, most: number) =>
  v.pipe(v.number(), v.safeInteger(), v.minValue(least), v.maxValue(most));

// Zero is an answer; what always has to be something is not zero.
export const centsSchema = wholeUpTo(0, greatestCents);
export const someCentsSchema = wholeUpTo(1, greatestCents);
// Hundredths of a percent.
export const rateSchema = wholeUpTo(0, 10_000);
export const countSchema = (most: number): ReturnType<typeof wholeUpTo> => wholeUpTo(1, most);
export const daySchema = v.pipe(v.string(), v.maxLength(10), v.check(isDay));
export const monthSchema = v.pipe(v.string(), v.regex(/^\d{4}-(0[1-9]|1[0-2])$/));
