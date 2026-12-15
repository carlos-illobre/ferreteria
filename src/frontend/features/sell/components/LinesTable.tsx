import type { JSX } from "preact";
import { Table } from "@lib/ui/index";
import { useSell } from "../useSell";
import { LineRow } from "./LineRow";
import styles from "./LinesTable.module.css";

const columns = [
  { label: "Producto y ganancia" },
  { label: "Cantidad" },
  { label: "Precio", isRight: true },
  { label: "Importe", isRight: true },
  { label: "" },
];

// The lines of the sale, newest on top (CU-09 step 3).
export const LinesTable = (): JSX.Element => {
  const sell = useSell();
  const selected = sell.selected.value;
  return (
    <Table class={styles.lines} columns={columns}>
      {sell.lines.value.map((line) => (
        <LineRow key={line.productId} line={line} isSelected={line === selected} />
      ))}
    </Table>
  );
};
