// RF-RS-17: an amount from whole cents: with its two decimals («$ 1.319.031,64»), as a receipt says it; short, a whole one goes
// without them («$ 28.000»), as the accountant's data say it.
import { formatThousands } from "@modules/es-ar/shared/formatThousands";

const decimalsOf = (rest: number, isShort: boolean): string =>
  isShort && rest === 0 ? "" : `,${String(rest).padStart(2, "0")}`;

export const formatCents = (cents: number, { isShort = false } = {}): string => {
  const whole = Math.floor(Math.abs(cents) / 100);
  return `${cents < 0 ? "− " : ""}$ ${formatThousands(whole)}${decimalsOf(Math.abs(cents) % 100, isShort)}`;
};
