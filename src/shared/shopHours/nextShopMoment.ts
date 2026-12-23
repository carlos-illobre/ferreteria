// RF-CF-09, ADR-0048 §6: the next time the shop opens or closes, strictly after an instant (the copies count their
// hours from the opening and the closing copy from the closing). null when no day opens.
import { addDays } from "@modules/es-ar/shared/addDays";
import type { ShopDay, ShopHours } from "./shopHours";
import { shopTime } from "./shopTime";

// Today and the next seven days: a week later the same weekday comes back.
const ahead = [0, 1, 2, 3, 4, 5, 6, 7];

export const nextShopMoment = (hours: ShopHours, after: Date, moment: keyof ShopDay): Date | null => {
  const today = shopTime.dayOf(after);
  for (const offset of ahead) {
    const day = addDays(today, offset);
    const opening = hours[shopTime.weekdayOf(day)];
    const at = opening ? shopTime.instantOf(day, opening[moment]) : null;
    if (at && at > after) return at;
  }
  return null;
};
