// CU-12 RF-CO-05
import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { parseDecimal } from "@lib/format/parseDecimal";
import styles from "./PercentInput.module.css";

export interface PercentInputProps {
  value: number;
  label: string;
  // Big: the order's discount in the side card.
  isBig?: boolean;
  // In a line of the table (a quieter «%»).
  isLine?: boolean;
  // A line's own discount, different from the order's: outlined.
  isOwn?: boolean;
  isDisabled?: boolean;
  tip?: string;
  // While typing (the order's) or once it is left (a line's: docs/ux/maqueta order.html «change»).
  isLive?: boolean;
  onChange: (value: number) => void;
}

const parse = (typed: string): number => parseDecimal(typed) ?? 0;

// «10 %» in a sunken box (docs/ux/maqueta order.html .pctin).
export const PercentInput = (props: PercentInputProps): JSX.Element => {
  const [text, setText] = useState(String(props.value));
  useEffect(() => setText(String(props.value)), [props.value]);
  const look = [styles.pct, props.isBig ? styles.big : "", props.isOwn ? styles.own : ""].join(" ");
  return (
    <span class={look} data-tip={props.tip}>
      <input
        class={styles.input}
        value={text}
        inputMode="decimal"
        aria-label={props.label}
        disabled={props.isDisabled}
        onInput={(event) => {
          setText(event.currentTarget.value);
          if (props.isLive) props.onChange(parse(event.currentTarget.value));
        }}
        onChange={(event) => props.isLive || props.onChange(parse(event.currentTarget.value))}
      />
      <span class={props.isLine ? styles.quieter : styles.quiet}>%</span>
    </span>
  );
};
