import type { JSX } from "preact";
import { useSell } from "../useSell";
import { LineRow } from "./LineRow";
import styles from "./LinesTable.module.css";

// The lines of the sale, newest on top (CU-09 step 3).
export const LinesTable = (): JSX.Element => {
  const sell = useSell();
  const selected = sell.selected.value;
  return (
    <div class={styles.wrap}>
      <table class={styles.table}>
        <thead>
          <tr>
            <th>Producto y ganancia</th>
            <th>Cantidad</th>
            <th class={styles.r}>Precio</th>
            <th class={styles.r}>Importe</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {sell.lines.value.map((line) => (
            <LineRow key={line.productId} line={line} isSelected={line === selected} />
          ))}
        </tbody>
      </table>
    </div>
  );
};
