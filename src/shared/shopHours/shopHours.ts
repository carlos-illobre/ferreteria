// The shop's hours (RF-CF-04, RNF-16, ADR-0048 §6): for each weekday, Monday first, the minute of Argentina's day it
// opens and the one it closes, or null when it does not open. A business setting of Administración: the copies
// and the service window follow it.

// One day: minutes since midnight in Argentina; it closes the same day, after it opens.
export interface ShopDay {
  opens: number;
  closes: number;
}

// Seven days, Monday to Sunday; null: closed all day.
export type ShopHours = (ShopDay | null)[];

const weekday: ShopDay = { opens: 9 * 60, closes: 17 * 60 };

// RF-CF-04: Monday to Friday from 9 to 17.
export const initialShopHours: ShopHours = [weekday, weekday, weekday, weekday, weekday, null, null];
