// CU-15 RF-RE-03
import type { JSX } from "preact";
import { formatMoney } from "@lib/format/formatMoney";
import { Pill, Table, TableCell, TableRow, Tile } from "@lib/ui/index";
import type { CostRow } from "../api";
import { dayMonth } from "../dayMonth";
import { useExpenses } from "../useExpenses";
import text from "./expensesText.module.css";
import styles from "./CostTable.module.css";

const columns = [
  { label: "Costo" },
  { label: "Categoría" },
  { label: "Fecha" },
  { label: "Monto", isRight: true },
];

const CostLine = ({ cost }: { cost: CostRow }): JSX.Element => (
  <TableRow>
    <TableCell isLead>
      <Tile icon={cost.icon} tone="muted" />
      <span class={text.row}>{cost.name}</span>
    </TableCell>
    <TableCell>
      <Pill tone="outline">{cost.category}</Pill>
    </TableCell>
    <TableCell class={`${text.quiet} ${text.num}`}>{dayMonth(cost.paidOn)}</TableCell>
    <TableCell isRight class={`${text.row} ${text.num}`}>
      {formatMoney(cost.amount)}
    </TableCell>
  </TableRow>
);

// The month's costs of the category chosen, in the order they were paid or noted.
export const CostTable = (): JSX.Element => (
  <Table columns={columns} class={styles.wrap}>
    {useExpenses().shown.value.map((cost) => (
      <CostLine key={cost.id} cost={cost} />
    ))}
  </Table>
);
