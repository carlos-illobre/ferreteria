// CU-15 RF-RE-03
import type { JSX } from "preact";
import { devCase } from "@lib/dev/devCase";
import { formatMoney } from "@lib/format/formatMoney";
import { Board, type BoardColumn } from "@lib/ui/index";
import { sumAmounts } from "@shared/expenses/sumAmounts";
import { isPaid, type BoardCost, type CostColumn } from "../boardCost";
import { useExpenses } from "../useExpenses";
import { BoardEmpty } from "./BoardEmpty";
import { CostCard } from "./CostCard";

const COLUMNS: BoardColumn<CostColumn>[] = [
  {
    id: "rec",
    title: "Para confirmar",
    icon: "calendar-clock",
    tone: "urgent",
    help: "Los costos que se repiten todos los meses (como el alquiler) se crean solos. Vos solo los pasás a Pagados, con un toque o arrastrándolos: quedan con el monto del mes pasado.",
  },
  { id: "paid", title: "Pagados en diciembre", shortTitle: "Pagados", icon: "circle-check", tone: "success" },
];

const columnOf = (cost: BoardCost): CostColumn => (isPaid(cost) ? "paid" : "rec");

const withSums = (items: BoardCost[], hasRecurring: boolean): BoardColumn<CostColumn>[] =>
  COLUMNS.map((column) => {
    const sum = sumAmounts(items.filter((cost) => columnOf(cost) === column.id));
    return {
      ...column,
      subtitle: sum ? formatMoney(sum) : "",
      phoneSubtitle: sum ? `Total ${formatMoney(sum)}` : "",
      empty: <BoardEmpty column={column.id} hasRecurring={hasRecurring} />,
    };
  });

// ?col= (development only) is the phone mockup's «Columna (tablero)».
const firstColumn = (hasRecurring: boolean): CostColumn =>
  (devCase("col") as CostColumn | null) ?? (hasRecurring ? "rec" : "paid");

// «Tablero»: the recurring costs to confirm and the ones paid this month, newest first; a recurring one
// goes to Pagados with one tap or by dragging it (the same confirmation as the list's, with Deshacer).
export const ExpensesBoard = (): JSX.Element => {
  const expenses = useExpenses();
  const category = expenses.category.value;
  const all: BoardCost[] = [...expenses.recurring.value, ...[...expenses.costs.value].reverse()];
  const items = all.filter((cost) => !category || cost.category === category);
  const hasRecurring = expenses.recurring.value.length > 0;
  return (
    <Board<CostColumn, BoardCost>
      label="Costos fijos por estado"
      columns={withSums(items, hasRecurring)}
      items={items}
      idOf={(cost) => cost.id}
      columnOf={columnOf}
      targetsOf={(cost) => (isPaid(cost) ? [] : ["paid"])}
      renderCard={(cost) => <CostCard cost={cost} />}
      moveTip={() => "Lo confirma con el monto del mes pasado"}
      onMove={(id) => {
        const as = expenses.confirm(id);
        return as ? { as } : false;
      }}
      column={firstColumn(hasRecurring)}
    />
  );
};
