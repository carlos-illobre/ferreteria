const two = (n: number): string => String(n).padStart(2, "0");

// «2026-12-11», 1 → «2026-12-10» (local dates, no time zone shifts).
export const daysBefore = (date: string, days: number): string => {
  const day = new Date(`${date}T12:00:00`);
  day.setDate(day.getDate() - days);
  return `${day.getFullYear()}-${two(day.getMonth() + 1)}-${two(day.getDate())}`;
};
