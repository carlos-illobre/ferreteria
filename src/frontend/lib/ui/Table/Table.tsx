import type { ComponentChildren, JSX } from "preact";
import { RowsSettled } from "../useRowAdded/RowsSettled";
import { useSettledRef } from "../useRowAdded/useSettledRef";
import styles from "./Table.module.css";

export interface TableColumn {
  label: string;
  isRight?: boolean;
}

// Also replaces catalog CatalogTable and sell LinesTable (their own copy of this CSS; sell keeps its
// narrower cells at 1440 and 1320 px in its class) and the kit.css .table-wrap boxes around an empty
// state (customers CustomersEmpty and CustomerDesktop .box, lists ListsDesktop .noLists, expenses NoCosts,
// invoices InvoicesDesktop .box, sales SalesTable .empty) through empty.
export interface TableProps {
  columns: TableColumn[];
  // TableRow elements.
  children?: ComponentChildren;
  // A new key (a filter changed) brings all the rows up again, one after the other.
  bodyKey?: string | number | undefined;
  // Shown in the table's card instead of the table (an Empty), when it is given.
  empty?: ComponentChildren;
  class?: string | undefined;
}

const Body = ({ children }: { children?: ComponentChildren }): JSX.Element => (
  <RowsSettled.Provider value={useSettledRef()}>
    <tbody>{children}</tbody>
  </RowsSettled.Provider>
);

// Rows in a rounded card with a header that stays on top while it scrolls
// (docs/ux/maqueta/kit/kit.css «Tabla»). The rows come up one after the other.
export const Table = ({
  columns,
  children,
  bodyKey,
  empty,
  class: className = "",
}: TableProps): JSX.Element => {
  if (empty !== undefined && empty !== null && empty !== false)
    return <div class={`${styles.wrap} ${className}`}>{empty}</div>;
  return (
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
        <Body key={bodyKey}>{children}</Body>
      </table>
    </div>
  );
};
