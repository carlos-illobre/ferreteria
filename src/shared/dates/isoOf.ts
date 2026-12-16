// The ISO day of a year, month and day.
const two = (value: number): string => String(value).padStart(2, "0");

// The ISO day of a year, a month (0–11) and a day of the month: 2026, 11, 4 → «2026-12-04».
export const isoOf = (year: number, month: number, day: number): string =>
  `${year}-${two(month + 1)}-${two(day)}`;
