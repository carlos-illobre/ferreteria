// CU-12 RF-CO-05
import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { formatPercent } from "@modules/es-ar/shared/formatPercent";
import { parseDecimal } from "@modules/es-ar/shared/parseDecimal";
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
  // Once the order is sent: the value as text, no field (RF-CO-06).
  isReadOnly?: boolean;
  tip?: string;
  // While typing (the order's) or once it is left (a line's).
  isLive?: boolean;
  onChange: (value: number) => void;
}

const parse = (typed: string): number => parseDecimal(typed) ?? 0;

const ReadOnly = ({ value, isBig, isOwn, tip }: PercentInputProps): JSX.Element => (
  <span
    class={[styles.read, isBig ? styles.readBig : "", isOwn ? styles.readOwn : ""].join(" ")}
    data-tip={tip}
  >
    {formatPercent(value)}
  </span>
);

// «10 %» in a sunken box; read-only, just the text.
export const PercentInput = (props: PercentInputProps): JSX.Element => {
  const [text, setText] = useState(String(props.value));
  useEffect(() => setText(String(props.value)), [props.value]);
  if (props.isReadOnly) return <ReadOnly {...props} />;
  const look = [styles.pct, props.isBig ? styles.big : "", props.isOwn ? styles.own : ""].join(" ");
  return (
    <span class={look} data-tip={props.tip}>
      <input
        class={styles.input}
        value={text}
        inputMode="decimal"
        aria-label={props.label}
        data-more=""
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
