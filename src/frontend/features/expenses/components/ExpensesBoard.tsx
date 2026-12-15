// CU-15 RF-RE-03
import type { JSX } from "preact";
import { devChoice } from "@lib/dev/devChoice";
import { Board, type BoardColumn } from "@lib/ui/index";
import { withColumnTotals } from "@domain/BoardTotals/withColumnTotals";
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

// ?col= (development only) is the phone mockup's «Columna (tablero)».
const firstCostColumn = (hasRecurring: boolean): CostColumn =>
  devChoice<CostColumn>("col", ["rec", "paid"]) ?? (hasRecurring ? "rec" : "paid");

// «Tablero»: the recurring costs to confirm and the ones paid this month, newest first; a recurring one
// goes to Pagados with one tap or by dragging it (the same confirmation as the list's, with Deshacer).
export const ExpensesBoard = (): JSX.Element => {
  const expenses = useExpenses();
  const category = expenses.category.value;
  const all: BoardCost[] = [...expenses.recurring.value, ...[...expenses.costs.value].reverse()];
  const items = all.filter((cost) => !category || cost.category === category);
  const hasRecurring = expenses.recurring.value.length > 0;
  const columns = withColumnTotals({
    columns: COLUMNS,
    items,
    columnOf,
    amountOf: (cost) => cost.amount,
    emptyOf: (column) => <BoardEmpty column={column.id} hasRecurring={hasRecurring} />,
  });
  return (
    <Board<CostColumn, BoardCost>
      label="Costos fijos por estado"
      columns={columns}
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
      column={firstCostColumn(hasRecurring)}
    />
  );
};
