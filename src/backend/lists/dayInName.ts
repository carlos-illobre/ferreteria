// ADR-0067 §5: the day a file's name says («lista_precios_14-8-2026.xlsx»); null: none, or more than one.
import { listDay } from "./recipe/listDay";

const written = /(?<!\d)\d{1,4}[-.]\d{1,2}[-.]\d{2,4}(?!\d)/g;

export const dayInName = (fileName: string): string | null => {
  const days = new Set((fileName.match(written) ?? []).flatMap((text) => listDay(text) ?? []));
  const [day = null] = days;
  return days.size === 1 ? day : null;
};
