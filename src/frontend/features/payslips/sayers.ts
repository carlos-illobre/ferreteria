// RF-RS-61: how the plain data are said: an amount, a percentage, yes or no.
import { formatPercent } from "@modules/es-ar/shared/formatPercent";
import type { Said } from "./datumText";
import { formatCents } from "./formatCents";

const percent = (rate: number): string => formatPercent(rate / 100);
const money = (cents: number): string => formatCents(cents, { isShort: true });

export const sayers = {
  percent,
  money,
  perEmployee: ({ content }: Said): string => `${money(content as number)} por empleado`,
  yesNo: ({ content }: Said): string => (content ? "Sí" : "No"),
};
