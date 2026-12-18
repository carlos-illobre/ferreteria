// Children one under the other with a gap, optionally coming in one after the other.
import type { ComponentChildren, JSX } from "preact";
import { dataOf } from "../dataOf/dataOf";
import styles from "./Stack.module.css";

export interface StackProps {
  children: ComponentChildren;
  // "none": the children touch (a list with its own rules between rows).
  gap?: "none" | "s2" | "s3" | "s4" | "s5";
  // One column that never grows past its parent (a long line ellipsizes instead of widening it).
  isOneColumn?: boolean;
  // The children come up one after the other, step ms apart (60 by default; the 7th on all together).
  isStaggered?: boolean;
  step?: number;
  class?: string | undefined;
  // Passed to the element (data-view-pane…).
  [data: `data-${string}`]: string | boolean | undefined;
}

const classOf = ({ gap = "s3", isOneColumn, isStaggered, class: className = "" }: StackProps): string =>
  [styles.stack, styles[gap], isOneColumn && styles.isOneColumn, isStaggered && styles.isStaggered, className]
    .filter(Boolean)
    .join(" ");

export const Stack = (props: StackProps): JSX.Element => (
  <div
    class={classOf(props)}
    style={props.isStaggered ? { "--stack-step": `${props.step ?? 60}ms` } : undefined}
    {...dataOf(props)}
  >
    {props.children}
  </div>
);
