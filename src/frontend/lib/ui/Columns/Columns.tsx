import type { ComponentChildren, JSX } from "preact";
import styles from "./Columns.module.css";

// Replaces the main + side grids of the desktop screens: catalog CatalogDesktop (.cat, side 380px),
// customers CustomersDesktop and CustomerDesktop (360px), anomalies AnomaliesDesktop (400px), feedback
// FeedbackDesktop (420px), lists ListsDesktop (clamp(320px, 26vw, 380px)), expenses ExpensesDesktop (360px,
// gap s5), invoices InvoicesDesktop and orders OrderDesktop (clamp(300px, 24vw, 340px), s5), orders
// OrdersDesktop (clamp(300px, 24vw, 360px), s5), sales SalesDesktop (360px), sell SellDesktop
// (clamp(310px, 25vw, 360px)), admin AdminDesktop (380px, s5), receive ReceiveDesktop .body (330px first,
// s5), price-history HistoryDesktop (clamp(300px, 26vw, 360px) first, s5), reports ReportsDesktop .main
// (360px, s4).
export interface ColumnsProps {
  // The main column. With mainRows it goes in a grid of those rows, 12 px apart (.cat-left…).
  children: ComponentChildren;
  side: ComponentChildren;
  // The side column's width (a length, clamp() included); without it, the class may set --columns-side
  // (a width that changes with the window); 360px by default.
  sideWidth?: string;
  mainRows?: string;
  gap?: "s4" | "s5" | "s6";
  // The side column on the left.
  isSideFirst?: boolean;
  class?: string | undefined;
  mainClass?: string | undefined;
}

const Main = ({ children, mainRows, mainClass = "" }: ColumnsProps): JSX.Element => {
  if (mainRows === undefined) return <>{children}</>;
  return (
    <div class={`${styles.main} ${mainClass}`} style={{ gridTemplateRows: mainRows }}>
      {children}
    </div>
  );
};

const classOf = ({ gap = "s6", isSideFirst, class: className = "" }: ColumnsProps): string =>
  `${styles.columns} ${styles[gap] ?? ""} ${isSideFirst ? styles.isSideFirst : ""} ${className}`;

export const Columns = (props: ColumnsProps): JSX.Element => {
  const { side, sideWidth, isSideFirst } = props;
  return (
    <div class={classOf(props)} style={sideWidth ? { "--columns-side": sideWidth } : undefined}>
      {isSideFirst && side}
      <Main {...props} />
      {!isSideFirst && side}
    </div>
  );
};
