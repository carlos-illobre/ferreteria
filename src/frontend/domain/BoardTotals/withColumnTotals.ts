import type { ComponentChildren } from "preact";
import { formatMoney } from "@lib/format/formatMoney";
import type { BoardColumn } from "@lib/ui/index";

export interface ColumnTotals<C extends string, T> {
  columns: BoardColumn<C>[];
  items: readonly T[];
  columnOf: (item: T) => C;
  // The pesos each card adds to its column's total.
  amountOf: (item: T) => number;
  // The box shown when the column has no cards.
  emptyOf?: (column: BoardColumn<C>) => ComponentChildren;
}

// Each board column with its total: «$ 12.500» under the title on the computer, «Total $ 12.500» above
// the cards on the phone, nothing when it adds up to 0 (docs/ux/maqueta/fb.js FB.board, sum).
// Replaces features/invoices/components/InvoicesBoard.tsx (columnsOf), features/orders/components/
// boardColumns.tsx, features/expenses/components/ExpensesBoard.tsx (withSums) and app/dev/boardSamples.tsx.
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
