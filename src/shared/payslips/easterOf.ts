// Easter Sunday of a year, as an ISO day (the Gregorian computus, Meeus/Jones/Butcher): the holidays of Carnival and Good Friday
// are counted from it.
const half = (year: number): { epact: number; weekday: number; golden: number } => {
  const [golden, century, rest] = [year % 19, Math.floor(year / 100), year % 100];
  const corrected = Math.floor((century - Math.floor((century + 8) / 25) + 1) / 3);
  const epact = (19 * golden + century - Math.floor(century / 4) - corrected + 15) % 30;
  const weekday = (32 + 2 * (century % 4) + 2 * Math.floor(rest / 4) - epact - (rest % 4)) % 7;
  return { epact, weekday, golden };
};

export const easterOf = (year: number): string => {
  const { epact, weekday, golden } = half(year);
  const late = Math.floor((golden + 11 * epact + 22 * weekday) / 451);
  const count = epact + weekday - 7 * late + 114;
  const [month, day] = [Math.floor(count / 31), (count % 31) + 1];
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
};
