// The contract of the shop's hours (RF-CF-04, ADR-0048 §6): what Administración sends, checked by the server.
import * as v from "valibot";
import { shopHoursLimits } from "./shopHoursLimits";

const { stepMinutes, lastMinute } = shopHoursLimits;

// A time of the day on the half-hour grid the screen offers.
const minuteSchema = v.pipe(
  v.number(),
  v.integer(),
  v.minValue(0),
  v.maxValue(lastMinute),
  v.multipleOf(stepMinutes),
);

// A day it opens: it closes the same day, after it opens. null: closed.
export const shopDaySchema = v.nullable(
  v.pipe(
    v.object({ opens: minuteSchema, closes: minuteSchema }),
    v.check(({ opens, closes }) => opens < closes, "closes after it opens"),
  ),
);

// RF-CF-04: only the days changed (Monday = 0), so one that somebody else changed meanwhile stays; or the seven days,
// Monday first, as a copy of the app opened before that sends them.
export const saveShopHoursSchema = v.union([
  v.object({
    changed: v.pipe(
      v.array(
        v.object({
          day: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(6)),
          opening: shopDaySchema,
        }),
      ),
      v.maxLength(7),
    ),
  }),
  v.object({ days: v.pipe(v.array(shopDaySchema), v.length(7)) }),
]);
