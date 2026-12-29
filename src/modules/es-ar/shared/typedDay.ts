// A day as somebody types it, with bars, dashes, dots or nothing between: «1/3/20», «12-12-2026», «12122026».
import { dateOf } from "./dateOf";
import { fullYear } from "./fullYear";

const separated = /^(\d{1,2})([/.-])(\d{1,2})\2(\d{4}|\d{2})$/;
const together = /^(\d{2})()(\d{2})(\d{4}|\d{2})$/;

// Its ISO day; null when it is not a day that exists.
export const typedDay = (typed: string): string | null => {
  const parts = separated.exec(typed.trim()) ?? together.exec(typed.trim());
  if (!parts) return null;
  const [day, , month, year] = parts.slice(1).map(String) as [string, string, string, string];
  const iso = [fullYear(year), month.padStart(2, "0"), day.padStart(2, "0")].join("-");
  // 31 February would pass to March.
  const time = dateOf(iso).getTime();
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(iso) ? iso : null;
};
