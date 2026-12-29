// Choose one option inside a screen; same shape as the tabs.
// The filled pill slides to the chosen option, like the tabs' ink.
import type { JSX } from "preact";
import { formatThousands } from "@modules/es-ar/shared/formatThousands";
import { Icon, type IconName } from "../Icon/Icon";
import styles from "./Segmented.module.css";
import { useSlidingInk } from "./useSlidingInk";

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: IconName;
  // How many there are with this option, after its label.
  count?: number;
  tip?: string;
}

export interface SegmentedProps<T extends string> {
  options: SegmentedOption<T>[];
  value: T;
  label: string;
  // So a Field and its form find it.
  id?: string | undefined;
  // As wide as its place: on the computer, an answer of a form. Otherwise it changes what is seen, and the arrows walk it
  // as tabs (data-tabs, RF-TE-04).
  isBlock?: boolean;
  // Only the icons show; the labels are read aloud (the phone's «Lista | Tablero»).
  isIconOnly?: boolean;
  class?: string | undefined;
  // The data-shortcut of the option after the chosen one: again and again, it goes round.
  shortcut?: string | undefined;
  onChange: (value: T) => void;
}

const nextOf = <T extends string>({ options, value }: SegmentedProps<T>): T | undefined =>
  options[(options.findIndex((option) => option.value === value) + 1) % options.length]?.value;

export const Segmented = <T extends string>(props: SegmentedProps<T>): JSX.Element => {
  const { box } = useSlidingInk<HTMLDivElement>(props.value, "[aria-checked=true]");
  const next = nextOf(props);
  return (
    <div
      ref={box}
      id={props.id}
      class={`${styles.segmented} ${props.isBlock ? styles.block : ""} ${props.class ?? ""}`}
      role="radiogroup"
      aria-label={props.label}
      data-tabs={props.isBlock ? undefined : ""}
    >
      <span class={styles.ink} data-ink aria-hidden="true" />
      {props.options.map((option) => (
        <SegmentedButton
          key={option.value}
          option={option}
          props={props}
          shortcut={option.value === next ? props.shortcut : undefined}
        />
      ))}
    </div>
  );
};

const SegmentedButton = <T extends string>({
  option: { value, label, icon, count, tip },
  props,
  shortcut,
}: {
  option: SegmentedOption<T>;
  props: SegmentedProps<T>;
  shortcut: string | undefined;
}): JSX.Element => (
  <button
    type="button"
    role="radio"
    aria-checked={value === props.value}
    aria-label={props.isIconOnly ? label : undefined}
    data-tip={tip}
    data-shortcut={shortcut}
    onClick={() => props.onChange(value)}
  >
    {icon && <Icon name={icon} size="s" />}
    {!props.isIconOnly && label}
    {count !== undefined && <span class={styles.n}>{formatThousands(count)}</span>}
  </button>
);
