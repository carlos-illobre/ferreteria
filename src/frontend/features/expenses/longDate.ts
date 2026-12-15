const WEEKDAYS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

// «2026-12-11» → «Vie 11/12/2026», as the mockup's date fields show it (fb.js FB.dateText).
export const longDate = (isoDate: string): string => {
  const [year, month, day] = isoDate.split("-").map(Number) as [number, number, number];
  const weekday = WEEKDAYS[new Date(year, month - 1, day).getDay()] ?? "";
  return `${weekday} ${isoDate.slice(8, 10)}/${isoDate.slice(5, 7)}/${year}`;
};
