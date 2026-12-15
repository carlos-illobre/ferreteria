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
  // Round chips (kit.css .chips) or stat pills (kit.css .stat-pills).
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

// Choose one of a few options shown at once, each with how many it has (docs/ux/maqueta/kit/kit.css
// .chips and .stat-pills). A radio group: the chosen one is checked, not pressed.
// Replaces the hand-made rows of: features/catalog/components/CatalogTools.tsx (isNowrap),
// features/sales/components/SaleChips.tsx (hidesEmpty, «all» isKept), features/feedback/components/
// FeedbackFilters.tsx StateChips, features/customers/components/FilterChips.tsx,
// features/anomalies/components/KindChips.tsx, features/expenses/components/CategoryChips.tsx,
// features/invoices/components/InvoiceFilters.tsx (stat, hidesEmpty, all but «late» isKept),
// features/orders/components/OrdersFilterPills.tsx (stat, hidesEmpty),
// features/expenses/components/CostFilters.tsx (stat, isNowrap); domain/ReasonPicker uses it.
export const ChipGroup = <T extends string | null>(props: ChipGroupProps<T>): JSX.Element => (
  <div
    class={`${styles.chips} ${props.isNowrap ? styles.nowrap : ""} ${props.class ?? ""}`}
    role="radiogroup"
    aria-label={props.label}
  >
    {props.options
      .filter((option) => isShown(option, props))
      .map((option) => (
        <Option key={String(option.value)} option={option} props={props} />
      ))}
  </div>
);
