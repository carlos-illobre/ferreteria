// RF-CF-04: whether a day of the shop's hours is the same as another: both closed, or open at the same times.
import type { ShopHours } from "@shared/shopHours/shopHours";

type Day = ShopHours[number] | undefined;

const keyOf = (opening: Day): string => (opening ? `${opening.opens}-${opening.closes}` : "closed");

export const isSameDay = (one: Day, other: Day): boolean => keyOf(one) === keyOf(other);
