// RF-RS-13 RF-RS-26 RF-RS-29 RF-RS-31 RNF-30: what may be written of a month's receipt. Whether the news can be true of that month and that
// person, the sums say (factProblems.ts).
import * as v from "valibot";
import { centsSchema, daySchema, monthSchema } from "./amountSchemas";
import { greatestCents } from "./factProblems";
import { shownText } from "./shownText";
import { typedWrong } from "./typedWrong";

const count = (most: number) => v.pipe(v.number(), v.safeInteger(), v.minValue(0), v.maxValue(most));
const days = count(31);
const minutes = count(31 * 24 * 60);

export const newsSchema = v.strictObject({
  ...{ absences: days, holidays: days, holidaysOff: days },
  // A page opened before it was asked does not send it.
  vacationDays: v.optional(days, 0),
  ...{ extraMinutes50: minutes, extraMinutes100: minutes, minutesAboveDay: minutes },
});

// The amounts nobody works out here (RF-RS-04). Zero says «No corresponde»; one that is not there is still missing.
export const monthAmountsSchema = v.strictObject({
  ...{ cashShortage: v.optional(centsSchema), driving: v.optional(centsSchema) },
  ...{ incomeTax: v.optional(centsSchema), bonus: v.optional(centsSchema) },
  ...{ vacation: v.optional(centsSchema), finalPay: v.optional(centsSchema) },
  finalPayFree: v.optional(centsSchema),
});

export const reasonSchema = shownText(200);

// What someone wrote over a line, signed as the line is; null goes back to what was worked out.
export const correctionSchema = v.strictObject({
  line: v.pipe(v.string(), v.nonEmpty(), v.maxLength(40)),
  written: v.nullable(
    v.strictObject({
      cents: v.pipe(v.number(), v.safeInteger(), v.minValue(-greatestCents), v.maxValue(greatestCents)),
      reason: reasonSchema,
    }),
  ),
});

// When it was paid, and the last deposit of contributions: its day and the month it is of (RF-RS-33). Where and in which bank are the
// business's data.
export const paymentSchema = v.strictObject({
  paidOn: daySchema,
  lastDeposit: v.pipe(
    v.strictObject({ on: daySchema, month: monthSchema }),
    v.check(({ on, month }) => month <= on.slice(0, 7), typedWrong),
  ),
});
export type Payment = v.InferOutput<typeof paymentSchema>;
