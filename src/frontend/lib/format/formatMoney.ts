// es-AR money, rounded to the peso: 15387.7 → "$ 15.388", −500 → "−$ 500" (a true minus sign; a subtraction in a
// calculation is written apart, «− $ 500»).
import { formatThousands } from "./formatThousands";
import { isNegativeMoney } from "./isNegativeMoney";

export const formatMoney = (value: number): string =>
  `${isNegativeMoney(value) ? "−" : ""}$ ${formatThousands(value)}`;
