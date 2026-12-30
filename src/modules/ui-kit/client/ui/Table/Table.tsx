// Rows in a rounded card with a header that stays on top while it scrolls. The rows come up one after the
// other.
import type { ComponentChildren, JSX, RefObject } from "preact";
import { RowsSettled } from "../useRowAdded/RowsSettled";
import { useSettledRef } from "../useRowAdded/useSettledRef";
import { MoreBelow } from "../MoreBelow/MoreBelow";
import styles from "./Table.module.css";

export interface TableColumn {
  label: string;
  isRight?: boolean;
}

// Also replaces catalog CatalogTable and sell LinesTable (their own copy of this CSS; sell keeps its
// narrower cells at 1440 and 1320 px in its class) and the boxes around an empty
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
  // On the phone the empty state sits in a card inside the list.
  isEmptyCard?: boolean;
  class?: string | undefined;
  // So a search box says it handles it (aria-controls).
  id?: string | undefined;
  // What holds the rows, to draw a long list a few at a time (useMoreRows), and then how many there are in all.
  rowsRef?: RefObject<HTMLTableSectionElement>;
  rowCount?: number | undefined;
}

const Body = ({
  children,
  rowsRef,
}: {
  children?: ComponentChildren;
  rowsRef: RefObject<HTMLTableSectionElement> | undefined;
}): JSX.Element => (
  <RowsSettled.Provider value={useSettledRef()}>
    <tbody ref={rowsRef ?? null}>{children}</tbody>
  </RowsSettled.Provider>
);

const isShown = (node: ComponentChildren): boolean => node !== undefined && node !== null && node !== false;

export const Table = ({
  columns,
  children,
  bodyKey,
  empty,
  isEmptyCard,
  class: className = "",
  id,
  rowsRef,
  rowCount,
}: TableProps): JSX.Element => {
  if (isShown(empty))
    return <div class={`${styles.wrap} ${isEmptyCard ? styles.isEmptyCard : ""} ${className}`}>{empty}</div>;
  return (
    <>
      <div class={`${styles.wrap} ${className}`}>
        <table id={id} class={styles.table} aria-rowcount={rowCount === undefined ? undefined : rowCount + 1}>
          <thead>
            <tr>
              {columns.map(({ label, isRight }, index) => (
                <th key={index} class={isRight ? styles.right : undefined}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <Body key={bodyKey} rowsRef={rowsRef}>
            {children}
          </Body>
        </table>
      </div>
      <MoreBelow />
    </>
  );
};
