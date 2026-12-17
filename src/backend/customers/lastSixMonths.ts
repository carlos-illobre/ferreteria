// CU-14, RF-CC-03: the month of a day and the five before it, oldest first: «2026-12-16» → «2026-07» … «2026-12».
export const lastSixMonths = (today: string): string[] => {
  const year = Number(today.slice(0, 4));
  const month = Number(today.slice(5, 7)) - 1;
  return [5, 4, 3, 2, 1, 0].map((back) =>
    new Date(Date.UTC(year, month - back, 1)).toISOString().slice(0, 7),
  );
};
