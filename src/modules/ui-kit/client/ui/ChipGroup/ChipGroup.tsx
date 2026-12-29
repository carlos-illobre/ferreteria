// Choose one of a few options shown at once, each with how many it has. A radio group: the chosen one is checked, not
// pressed. The arrows walk it as tabs (data-tabs, RF-TE-04).
import type { JSX } from "preact";
import { Chip } from "../Chip/Chip";
import { StatPill } from "../StatPill/StatPill";
import styles from "./ChipGroup.module.css";

export interface ChipGroupOption<T extends string | null> {
  value: T;
  label: string;
  // How many there are with this option (the chip's number; the stat pill's, always shown).
  count?: number;
  // The colour of the stat pill's number.
  tone?: "neutral" | "urgent" | "error" | "success";
  // Offered even when it counts zero (the «all» option).
  isKept?: boolean;
}

export interface ChipGroupProps<T extends string | null> {
  options: ChipGroupOption<T>[];
  value: T;
  // Read aloud for the group.
  label: string;
  // Round chips or stat pills.
  look?: "chip" | "stat";
  // The options that count zero are left out, except the chosen one and the kept ones.
  hidesEmpty?: boolean;
  // One row on the computer (they wrap on the phone); otherwise they always wrap.
  isNowrap?: boolean;
  class?: string | undefined;
  onChange: (value: T) => void;
}

const isShown = <T extends string | null>(option: ChipGroupOption<T>, props: ChipGroupProps<T>): boolean =>
  !props.hidesEmpty || option.isKept || option.count !== 0 || option.value === props.value;

const Option = <T extends string | null>({
  option,
  props,
}: {
  option: ChipGroupOption<T>;
  props: ChipGroupProps<T>;
}): JSX.Element => {
  const isSelected = option.value === props.value;
  const onClick = (): void => props.onChange(option.value);
  if (props.look === "stat")
    return (
      <StatPill
        label={option.label}
        count={option.count ?? 0}
        tone={option.tone ?? "neutral"}
        isSelected={isSelected}
        isRadio
        onClick={onClick}
      />
    );
  return (
    <Chip isSelected={isSelected} count={option.count} isRadio onClick={onClick}>
      {option.label}
    </Chip>
  );
};

export const ChipGroup = <T extends string | null>(props: ChipGroupProps<T>): JSX.Element => (
  <div
    class={`${styles.chips} ${props.isNowrap ? styles.nowrap : ""} ${props.class ?? ""}`}
    role="radiogroup"
    aria-label={props.label}
    data-tabs
  >
    {props.options
      .filter((option) => isShown(option, props))
      .map((option) => (
        <Option key={String(option.value)} option={option} props={props} />
      ))}
  </div>
);
