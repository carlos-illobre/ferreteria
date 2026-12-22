// RF-CF-09, ADR-0048 §6: whether the shop is open at an instant, by Argentina's clock (ADR-0023 §5).
import type { ShopHours } from "./shopHours";
import { shopTime } from "./shopTime";

export const isShopOpen = (hours: ShopHours, instant: Date): boolean => {
  const day = shopTime.dayOf(instant);
  const today = hours[shopTime.weekdayOf(day)];
  if (!today) return false;
  return shopTime.instantOf(day, today.opens) <= instant && instant < shopTime.instantOf(day, today.closes);
};
