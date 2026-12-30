// The shop's hours in param (RF-CF-04, ADR-0048 §6): two values per weekday, in minutes, Monday = 0; a closed day
// stores 0 and 0. Like every parameter, only what differs from the initial value is stored.
import * as v from "valibot";
import { shopDaySchema } from "./schemas";
import { initialShopHours, type ShopHours } from "./shopHours";

const days = [0, 1, 2, 3, 4, 5, 6] as const;
const opensId = (day: number): string => `shopOpens${day}`;
const closesId = (day: number): string => `shopCloses${day}`;

export const shopHoursParamIds = days.flatMap((day) => [opensId(day), closesId(day)]);

// Each param id of those days (all of them, if not said) with its value in minutes.
export const shopHoursParams = (hours: ShopHours, of: readonly number[] = days): Record<string, number> =>
  Object.fromEntries(
    of.flatMap((day) => [
      [opensId(day), hours[day]?.opens ?? 0],
      [closesId(day), hours[day]?.closes ?? 0],
    ]),
  );

const initialParams = shopHoursParams(initialShopHours);

// The hours from what param holds (in minutes); a day that is not a valid opening is closed.
export const shopHoursOf = (stored: Partial<Record<string, number>>): ShopHours =>
  days.map((day) => {
    const valueOf = (id: string): number => stored[id] ?? Number(initialParams[id]);
    const opening = { opens: valueOf(opensId(day)), closes: valueOf(closesId(day)) };
    return v.is(shopDaySchema, opening) ? opening : null;
  });
