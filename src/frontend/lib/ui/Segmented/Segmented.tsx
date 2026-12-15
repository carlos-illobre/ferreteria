import type { JSX } from "preact";
import { formatThousands } from "../../format/formatThousands";
import { Icon, type IconName } from "../Icon/Icon";
import styles from "./Segmented.module.css";

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: IconName;
  // How many there are with this option, after its label (price-history.html .segmented .n).
  count?: number;
}

export interface SegmentedProps<T extends string> {
  options: SegmentedOption<T>[];
  value: T;
  label: string;
  isBlock?: boolean;
  class?: string | undefined;
  onChange: (value: T) => void;
}

// Choose one option inside a screen; same shape as the tabs (docs/ux/maqueta/kit/kit.css .segmented).
export const Segmented = <T extends string>(props: SegmentedProps<T>): JSX.Element => (
  <div
    class={`${styles.segmented} ${props.isBlock ? styles.block : ""} ${props.class ?? ""}`}
    role="radiogroup"
    aria-label={props.label}
  >
    {props.options.map(({ value, label, icon, count }) => (
      <button
        key={value}
        type="button"
        role="radio"
        aria-checked={value === props.value}
        onClick={() => props.onChange(value)}
      >
        {icon && <Icon name={icon} size="s" />}
        {label}
        {count !== undefined && <span class={styles.n}>{formatThousands(count)}</span>}
      </button>
    ))}
  </div>
);
