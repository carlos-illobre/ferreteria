// The lines of the sale, newest on top (CU-09 step 3).
import type { JSX } from "preact";
import { Table } from "@modules/ui-kit/client/ui/index";
import { useSell } from "../useSell";
import { LineRow } from "./LineRow";
import styles from "./LinesTable.module.css";

const columns = [
  { label: "Producto y ganancia" },
  { label: "Cantidad" },
  { label: "Precio por unidad", isRight: true },
  { label: "Precio total", isRight: true },
  { label: "" },
];

export const LinesTable = (): JSX.Element => {
  const sell = useSell();
  const selected = sell.selected.value;
  const lines = sell.lines.value;
  const latest = lines.find((line) => line.productId === sell.latestId.value) ?? lines[0];
  return (
    <Table class={styles.lines} columns={columns}>
      {lines.map((line) => (
        <LineRow key={line.productId} line={line} isSelected={line === selected} isLatest={line === latest} />
      ))}
    </Table>
  );
};
