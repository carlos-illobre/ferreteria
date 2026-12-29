// RF-RS-22: which agreement the scale is of, until when it reaches and whether someone confirmed it: never passed off as current.
import { dayMonthYear } from "@modules/es-ar/shared/dayMonthYear";
import type { ScaleData } from "@shared/payslips/types";
import { monthsFrom } from "./monthsFrom";
import { monthText } from "./monthText";

export const scaleNotice = ({ scale, savedAt, state }: ScaleData): string => {
  if (!scale) return "Ninguna escala llega a este mes. Hasta cargar una, no se aprueba ningún recibo.";
  const [last] = monthsFrom(scale.from, scale.raise.length + 1).slice(-1);
  const name = `${scale.name.charAt(0).toLowerCase()}${scale.name.slice(1)}`;
  const end =
    state === "confirmed" && savedAt
      ? `Confirmada el ${dayMonthYear(savedAt.slice(0, 10))}.`
      : "Falta confirmarla.";
  return `Empleados de Comercio, ${name}. Llega hasta ${monthText(String(last))}. ${end}`;
};
