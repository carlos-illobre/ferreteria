// The main and side columns of a desktop screen.
import type { ComponentChildren, JSX } from "preact";
import { dataOf } from "../dataOf/dataOf";
import styles from "./Columns.module.css";

export interface ColumnsProps {
  // The main column. With mainRows it goes in a grid of those rows, 12 px apart (.cat-left…), one column
  // that never grows past it.
  children: ComponentChildren;
  side: ComponentChildren;
  // The side column's width (a length, clamp() included); without it, the class may set --columns-side
  // (a width that changes with the window); 360px by default.
  sideWidth?: string;
  mainRows?: string | undefined;
  gap?: "s4" | "s5" | "s6";
  // The side column on the left.
  isSideFirst?: boolean;
  class?: string | undefined;
  // Passed to the element (data-view-pane…).
  [data: `data-${string}`]: string | boolean | undefined;
}

const Main = ({ children, mainRows }: Pick<ColumnsProps, "children" | "mainRows">): JSX.Element => {
  if (mainRows === undefined) return <>{children}</>;
  return (
    <div class={styles.main} style={{ gridTemplateRows: mainRows }}>
      {children}
    </div>
  );
};

const classOf = ({ gap = "s6", isSideFirst, class: className = "" }: ColumnsProps): string =>
  `${styles.columns} ${styles[gap] ?? ""} ${isSideFirst ? styles.isSideFirst : ""} ${className}`;

export const Columns = (props: ColumnsProps): JSX.Element => {
  const { children, side, sideWidth, mainRows, isSideFirst } = props;
  return (
    <div
      class={classOf(props)}
      style={sideWidth ? { "--columns-side": sideWidth } : undefined}
      {...dataOf(props)}
    >
      {isSideFirst && side}
      <Main mainRows={mainRows}>{children}</Main>
      {!isSideFirst && side}
    </div>
  );
};
