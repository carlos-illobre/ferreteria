import type { JSX } from "preact";
import { formatThousands } from "../../format/formatThousands";
import { Icon, type IconName } from "../Icon/Icon";
import styles from "./Segmented.module.css";
import { useSlidingInk } from "./useSlidingInk";

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: IconName;
  // How many there are with this option, after its label (price-history.html .segmented .n).
  count?: number;
  tip?: string;
}

export interface SegmentedProps<T extends string> {
  options: SegmentedOption<T>[];
  value: T;
  label: string;
  isBlock?: boolean;
  // Only the icons show; the labels are read aloud (the phone's «Lista | Tablero»).
  isIconOnly?: boolean;
  class?: string | undefined;
  onChange: (value: T) => void;
}

// Choose one option inside a screen; same shape as the tabs (docs/ux/maqueta/kit/kit.css .segmented).
// The filled pill slides to the chosen option, like the tabs' ink.
export const Segmented = <T extends string>(props: SegmentedProps<T>): JSX.Element => {
  const { box } = useSlidingInk<HTMLDivElement>(props.value, "[aria-checked=true]");
  return (
    <div
      ref={box}
      class={`${styles.segmented} ${props.isBlock ? styles.block : ""} ${props.class ?? ""}`}
      role="radiogroup"
      aria-label={props.label}
    >
      <span class={styles.ink} data-ink aria-hidden="true" />
      {props.options.map((option) => (
        <SegmentedButton key={option.value} option={option} props={props} />
      ))}
    </div>
  );
};

const SegmentedButton = <T extends string>({
  option: { value, label, icon, count, tip },
  props,
}: {
  option: SegmentedOption<T>;
  props: SegmentedProps<T>;
}): JSX.Element => (
  <button
    type="button"
    role="radio"
    aria-checked={value === props.value}
    aria-label={props.isIconOnly ? label : undefined}
    data-tip={tip}
    onClick={() => props.onChange(value)}
  >
    {icon && <Icon name={icon} size="s" />}
    {!props.isIconOnly && label}
    {count !== undefined && <span class={styles.n}>{formatThousands(count)}</span>}
  </button>
);
