// RF-RS-13: how each thing that may happen in a month is asked, and in which steps it is counted.
import { formatDecimal } from "@modules/es-ar/shared/formatDecimal";
import type { MonthNews } from "@modules/payslip/shared/monthTypes";

interface NewsText {
  name: string;
  detail: string;
  // Of the unit of the month's news: a day, or half an hour in minutes.
  step: number;
}

export const newsTexts: Readonly<Record<keyof MonthNews, NewsText>> = {
  absences: { name: "¿Faltó sin justificar?", detail: "Con más de una pierde la asistencia", step: 1 },
  extraMinutes50: { name: "¿Hizo horas extra?", detail: "De lunes a sábado a la mañana", step: 30 },
  extraMinutes100: {
    ...{ name: "¿Hizo horas extra al doble?", detail: "Sábado a la tarde, domingo o feriado", step: 30 },
  },
  minutesAboveDay: {
    ...{ name: "¿Hizo horas de más?", detail: "Las que pasan su jornada, hasta la completa", step: 30 },
  },
  holidays: { name: "¿Trabajó un feriado?", detail: "Se paga un día más", step: 1 },
  holidaysOff: { name: "¿Hubo un feriado que no trabajó?", detail: "Se paga aparte, como feriado", step: 1 },
  vacationDays: {
    ...{ name: "¿Tomó vacaciones?", detail: "Cuántos días. El contador pone lo que se suma", step: 1 },
  },
};

const isTime = (id: keyof MonthNews): boolean => newsTexts[id].step > 1;

export const newsAmount = (id: keyof MonthNews, amount: number): { value: string; unit: string } => {
  const shown = isTime(id) ? amount / 60 : amount;
  const unit = isTime(id) ? "hora" : "día";
  return { value: formatDecimal(shown), unit: shown === 1 ? unit : `${unit}s` };
};
