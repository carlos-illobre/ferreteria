// Each board column with its total: «$ 12.500» under the title on the computer, «Total $ 12.500» above the cards on
// the phone, nothing when it adds up to 0.
import type { ComponentChildren } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import type { BoardColumn } from "@modules/ui-kit/client/ui/index";

export interface ColumnTotals<C extends string, T> {
  columns: BoardColumn<C>[];
  items: readonly T[];
  columnOf: (item: T) => C;
  // The pesos each card adds to its column's total.
  amountOf: (item: T) => number;
  // The box shown when the column has no cards.
  emptyOf?: (column: BoardColumn<C>) => ComponentChildren;
}

export const withColumnTotals = <C extends string, T>(totals: ColumnTotals<C, T>): BoardColumn<C>[] =>
  totals.columns.map((column) => {
    const sum = totals.items
      .filter((item) => totals.columnOf(item) === column.id)
      .reduce((all, item) => all + totals.amountOf(item), 0);
    const empty = totals.emptyOf ? { empty: totals.emptyOf(column) } : {};
    return {
      ...column,
      subtitle: sum ? formatMoney(sum) : "",
      phoneSubtitle: sum ? `Total ${formatMoney(sum)}` : "",
      ...empty,
    };
  });
