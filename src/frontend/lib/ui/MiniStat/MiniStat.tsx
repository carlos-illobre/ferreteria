import type { ComponentChildren, JSX } from "preact";
import styles from "./MiniStat.module.css";

// Replaces the sunken label + value boxes: count countCard .box (FoundFacts, ProgressCard), product
// card .box (PriceCompare with help, StockGrid), receive ReadCard .box (ReadBoxes, size "sm", onClick + tip)
// and reports BusinessPanel .box (BusinessBoxes, isRound, note, onClick).
export interface MiniStatProps {
  // The small quiet line on top.
  label: ComponentChildren;
  // Its «?», at the right end of the label.
  help?: ComponentChildren;
  // The value, styled by the caller (a row, a number…).
  children: ComponentChildren;
  // A quiet line under the value.
  note?: ComponentChildren;
  // "sm": 8 px top and bottom instead of 10.
  size?: "sm" | "md";
  // 16 px corners instead of 12.
  isRound?: boolean;
  // With onClick it is a button; tip says what it does.
  tip?: string | undefined;
  ariaLabel?: string | undefined;
  onClick?: ((event: MouseEvent) => void) | undefined;
  class?: string | undefined;
}

const classOf = ({ size, isRound, onClick, class: className = "" }: MiniStatProps): string =>
  [
    styles.box,
    size === "sm" ? styles.sm : "",
    isRound ? styles.isRound : "",
    onClick ? styles.isAction : "",
    className,
  ].join(" ");

const Parts = ({ label, help, children, note }: MiniStatProps): JSX.Element => (
  <>
    <span class={`${styles.label} ${help ? styles.hasHelp : ""}`}>
      {label}
      {help}
    </span>
    {children}
    {note !== undefined && <span class={styles.label}>{note}</span>}
  </>
);

export const MiniStat = (props: MiniStatProps): JSX.Element => {
  if (!props.onClick)
    return (
      <div class={classOf(props)}>
        <Parts {...props} />
      </div>
    );
  return (
    <button
      type="button"
      class={classOf(props)}
      data-tip={props.tip}
      aria-label={props.ariaLabel}
      onClick={props.onClick}
    >
      <Parts {...props} />
    </button>
  );
};
