// CU-14 RF-CC-02 RF-CC-04
import type { JSX } from "preact";
import { formatMoney } from "@lib/format/formatMoney";
import { Table, TableCell, TableRow } from "@lib/ui/index";
import { accountLinePrice } from "@shared/customers/accountLinePrice";
import type { AccountLine } from "@shared/customers/types";
import type { Product } from "@shared/sell/types";
import { quantityText } from "../accountText";
import { useAccount } from "../useAccount";
import { LineFormula } from "./LineFormula";
import text from "./customersText.module.css";
import styles from "./OwedTable.module.css";

const columns = [
  { label: "Fecha" },
  { label: "Producto" },
  { label: "Cantidad", isRight: true },
  { label: "Precio hoy", isRight: true },
  { label: "Debe", isRight: true },
];

interface LineRowProps {
  line: AccountLine;
  product: Product;
  index: number;
}

const LineRow = ({ line, product, index }: LineRowProps): JSX.Element => {
  const store = useAccount();
  const isOpen = store.openLine.value === index;
  const price = accountLinePrice(line, product);
  return (
    <>
      <TableRow isOpen={isOpen} class={styles.row} onClick={() => store.toggleLine(index)}>
        <TableCell class={`${text.row} ${text.num}`}>{line.date}</TableCell>
        <TableCell>
          <span class={`${text.row} ${styles.name}`}>{product.name}</span>
          <span class={text.quieter}>
            {`Lo llevó a ${formatMoney(line.takenPrice)} c/u${line.manualPrice === null ? "" : " · precio a mano"}`}
          </span>
        </TableCell>
        <TableCell isRight class={text.num}>
          {quantityText(line, product)}
        </TableCell>
        <TableCell isRight class={`${text.num} ${text.quiet}`}>
          {formatMoney(price)}
        </TableCell>
        <TableCell isRight class={`${text.row} ${text.num}`}>
          {formatMoney(price * line.quantity)}
        </TableCell>
      </TableRow>
      {isOpen && (
        <TableRow tone="sunken" class={styles.formulaRow}>
          <TableCell colSpan={5}>
            <LineFormula line={line} product={product} class={styles.formula} />
          </TableCell>
        </TableRow>
      )}
    </>
  );
};

// RF-CC-02: what the customer took, newest first, at today's price; a row opens its calculation.
export const OwedTable = (): JSX.Element => {
  const store = useAccount();
  return (
    <Table columns={columns} class={styles.wrap}>
      {store.account.value.lines.map((line, index) => {
        const product = store.products.find(({ id }) => id === line.productId);
        return (
          product && (
            <LineRow key={`${line.date}-${line.productId}`} line={line} product={product} index={index} />
          )
        );
      })}
    </Table>
  );
};
