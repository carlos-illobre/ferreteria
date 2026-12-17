// Lines with a bar that measures each one against the largest.
import type { ComponentChildren, JSX } from "preact";
import { Meter } from "../Meter/Meter";
import styles from "./MeterRows.module.css";

export interface MeterRow {
  key: string;
  // The left side of the line (a name, a pill…), styled by the caller.
  label: ComponentChildren;
  // The amount on the right, already formatted.
  amount: ComponentChildren;
  value: number;
  // What the bar is of, for screen readers.
  meterLabel: string;
}

// Replaces the ranked lines with a bar: customers DebtSide TopDebtors (gap 10), expenses ByCategory
// (gap "s2", head: its GroupHead isFlush), invoices OwedList (gap 10, isBaseline).
export interface MeterRowsProps {
  rows: MeterRow[];
  // A first line over the rows, in the same grid (a GroupHead).
  head?: ComponentChildren;
  // 10 px between lines, or "s2" (8 px).
  gap?: "10" | "s2";
  // Label and amount on their baseline (a pill beside text).
  isBaseline?: boolean;
  tone?: "action" | "brand";
  class?: string | undefined;
}

export const MeterRows = ({
  rows,
  head,
  gap = "10",
  isBaseline,
  tone = "brand",
  class: className = "",
}: MeterRowsProps): JSX.Element => {
  const max = Math.max(1, ...rows.map(({ value }) => value));
  return (
    <div class={`${styles.rows} ${gap === "s2" ? styles.s2 : ""} ${className}`}>
      {head}
      {rows.map((row) => (
        <div key={row.key}>
          <div class={`${styles.line} ${isBaseline ? styles.isBaseline : ""}`}>
            {row.label}
            <span class={styles.amount}>{row.amount}</span>
          </div>
          <Meter value={Math.round((100 * row.value) / max)} tone={tone} label={row.meterLabel} />
        </div>
      ))}
    </div>
  );
};
