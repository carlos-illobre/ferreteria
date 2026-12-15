const DAYS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

// «2026-12-10» → «Jueves 10/12», the way the screen names a past day (RF-VE-12).
export const dayLabel = (date: string): string => {
  const weekday = DAYS[new Date(`${date}T12:00:00`).getDay()] ?? "";
  return `${weekday} ${date.slice(8, 10)}/${date.slice(5, 7)}`;
};
