// The main and side columns of a desktop screen.
import type { ComponentChildren, JSX } from "preact";
import { dataOf } from "../dataOf/dataOf";
import styles from "./Columns.module.css";

export interface ColumnsProps {
  // The main column. With mainRows it goes in a grid of those rows, 12 px apart (.cat-left…), one column
  // that never grows past it.
  children: ComponentChildren;
  // Nothing (null, false): the main column takes the whole width.
  side: ComponentChildren;
  // The side column's width (a length, clamp() included); without it, the class may set --columns-side
  // (a width that changes with the window); 360px by default.
  sideWidth?: string;
  mainRows?: string | undefined;
  gap?: "s4" | "s5" | "s6";
  // The side column on the left.
  isSideFirst?: boolean;
  // With large text in the smallest window the side goes under the main column: for a main column that needs the width (a
  // table), never for a side that shows what was chosen in it.
  canStack?: boolean;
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

// Without a side, the main column alone; else the side on its side.
const layoutOf = ({ side, isSideFirst }: ColumnsProps): string | undefined => {
  if (side === null || side === false) return styles.isAlone;
  return isSideFirst ? styles.isSideFirst : undefined;
};

// A side that takes a share of the width, not a length: with large text there is no length to change.
const shareOf = ({ sideWidth }: ColumnsProps): string | undefined =>
  sideWidth?.includes("fr") ? styles.isShared : undefined;

const classOf = (props: ColumnsProps): string => {
  const { gap = "s6", canStack, class: className } = props;
  const stack = canStack && styles.canStack;
  return [styles.columns, styles[gap], layoutOf(props), shareOf(props), stack, className]
    .filter(Boolean)
    .join(" ");
};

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
