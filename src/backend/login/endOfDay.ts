// RF-US-09 (ADR-0031 §2): the phone stays unlocked until 23:59 of the business day in Argentina, which has had
// no daylight saving time since 2009: always UTC-3.
import { businessDay } from "@backend/app/businessDay";

export const endOfDay = (now: Date): Date => new Date(`${businessDay(now)}T23:59:59.999-03:00`);
