import { formatThousands } from "./formatThousands";

// es-AR money, rounded to the peso: 15387.7 → "$ 15.388", −500 → "- $ 500".
export const formatMoney = (value: number): string =>
  `${value < 0 && Math.round(value) !== 0 ? "- " : ""}$ ${formatThousands(value)}`;
