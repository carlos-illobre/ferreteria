// RF-AU-19 (S4 UI-13): today as «Entre dos fechas» offers it: the shop's day of now in Buenos Aires, so a screen open
// since yesterday offers the new day; never before the day the server said (a device whose clock is behind).
import { shopTime } from "@shared/shopHours/shopTime";

export const activityToday = (serverToday: string, now: Date): string => {
  const day = shopTime.dayOf(now);
  return day > serverToday ? day : serverToday;
};
