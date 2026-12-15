import type { ComponentChildren, JSX } from "preact";
import { RowsSettled } from "../useRowAdded/RowsSettled";
import { useSettledRef } from "../useRowAdded/useSettledRef";
import styles from "./Table.module.css";

export interface TableColumn {
  label: string;
  isRight?: boolean;
}

export interface TableProps {
  columns: TableColumn[];
  // TableRow elements.
  children: ComponentChildren;
  class?: string | undefined;
}

// Rows in a rounded card with a header that stays on top while it scrolls
// (docs/ux/maqueta/kit/kit.css «Tabla»). The rows come up one after the other.
export const Table = ({ columns, children, class: className = "" }: TableProps): JSX.Element => (
  <div class={`${styles.wrap} ${className}`}>
    <table class={styles.table}>
      <thead>
        <tr>
          {columns.map(({ label, isRight }, index) => (
            <th key={index} class={isRight ? styles.right : undefined}>
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <RowsSettled.Provider value={useSettledRef()}>
        <tbody>{children}</tbody>
      </RowsSettled.Provider>
    </table>
  </div>
);
