// CU-15 RF-RE-03
import type { JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Pill, Table, TableCell, TableRow, Tile } from "@modules/ui-kit/client/ui/index";
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import type { CostRow } from "../costRows";
import { useExpenses } from "../useExpenses";

const columns = [
  { label: "Costo" },
  { label: "Categoría" },
  { label: "Fecha" },
  { label: "Monto", isRight: true },
];

const CostLine = ({ cost }: { cost: CostRow }): JSX.Element => (
  <TableRow viewItem={cost.id}>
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
  <Table columns={columns}>
    {useExpenses().shown.value.map((cost) => (
      <CostLine key={cost.id} cost={cost} />
    ))}
  </Table>
);
