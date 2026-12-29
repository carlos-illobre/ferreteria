// CU-10 RF-VE-09: why the cash is not only what the day sold: money that moved on another day than its sale.
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { sumBy } from "@shared/arrays/sumBy";
import { soldWith, takenWith } from "@shared/sales/cashTotals";
import { countedMethods, type MethodAmount, type SalesDay } from "@shared/sales/types";

const totalOf = (moves: MethodAmount[]): number => sumBy(moves, ({ amount }) => amount);

export const cashNotes = ({ sales, moves }: Pick<SalesDay, "sales" | "moves">): string[] => {
  const later = sumBy(countedMethods, (method) => takenWith(sales, method) - soldWith(sales, method));
  return [
    { amount: totalOf(moves.paid), text: "entraron de pagos de cuentas corrientes" },
    {
      amount: totalOf(moves.givenBack),
      text: "salieron por lo que se devolvió de otros días y de cuentas corrientes",
    },
    { amount: later, text: "se devolvieron otro día y salen de la caja de ese día" },
  ].flatMap(({ amount, text }) => (amount >= 0.5 ? [`${formatMoney(amount)} ${text}.`] : []));
};
