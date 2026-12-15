// CU-04 RF-LP-07
import type { JSX } from "preact";
import { formatMoney } from "@lib/format/formatMoney";
import { Table, TableCell, TableRow } from "@lib/ui/index";
import type { PriceChange } from "@shared/lists/types";
import { useHistory } from "../useHistory";
import { ChangeCell } from "./ChangeCell";
import { useOpenProduct } from "./useOpenProduct";
import text from "./historyText.module.css";

const columns = [
  { label: "Producto" },
  { label: "Antes", isRight: true },
  { label: "Ahora", isRight: true },
  { label: "Cambio", isRight: true },
];

const Price = ({ value }: { value: number | null }): JSX.Element =>
  value === null ? <span class={text.quieter}>—</span> : <>{formatMoney(value)}</>;

const Row = ({ change }: { change: PriceChange }): JSX.Element => {
  const open = useOpenProduct();
  const onClick = change.productId
    ? (event: MouseEvent) => open(change, event.currentTarget as Element)
    : undefined;
  return (
    <TableRow {...(onClick ? { onClick } : {})}>
      <TableCell>
        <span class={text.nm}>
          <span class={text.row} data-change-name>
            {change.name}
          </span>
          <span class={text.quieter}>{change.code}</span>
        </span>
      </TableCell>
      <TableCell isRight class={`${text.num} ${text.quiet}`}>
        <Price value={change.before} />
      </TableCell>
      <TableCell isRight class={`${text.num} ${text.row}`}>
        <Price value={change.now} />
      </TableCell>
      <TableCell isRight>
        <ChangeCell change={change} />
      </TableCell>
    </TableRow>
  );
};

// Each product with its price before and now; they come in again with each filter (P-12b).
export const ChangesTable = (): JSX.Element => {
  const history = useHistory();
  return (
    <Table key={`${history.openId.value ?? ""}-${history.kind.value}`} columns={columns}>
      {history.rows.value.map((change) => (
        <Row key={change.code} change={change} />
      ))}
    </Table>
  );
};
