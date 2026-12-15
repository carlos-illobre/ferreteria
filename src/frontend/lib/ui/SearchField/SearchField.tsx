import type { JSX, RefObject } from "preact";
import { useRef } from "preact/hooks";
import { Icon } from "../Icon/Icon";
import { useAutoFocus } from "../useAutoFocus/useAutoFocus";
import styles from "./SearchField.module.css";

// What a caller may add on the input.
export interface SearchInputProps {
  // A combobox with its own list (ProductFinder): no type="search", so Escape closes the list instead
  // of clearing what was typed.
  isCombobox?: boolean;
  isExpanded?: boolean;
  // Read aloud instead of the placeholder.
  label?: string;
  onFocus?: () => void;
  // Instead of the field's own (Enter → onEnter).
  onKeyDown?: (event: KeyboardEvent) => void;
}

export interface SearchFieldProps {
  value: string;
  placeholder: string;
  // sm: 40 px, as a field with a search affix (kit.css .input-group: sell.html customer search);
  // md: kit.css .search; lg: the big one at the top of a screen (kit.css .search.lg).
  size?: "sm" | "md" | "lg";
  // The same as size="lg" (kept for the screens that use it).
  isLarge?: boolean;
  // The cursor goes in when it shows up (after focusDelay ms): the one way (useAutoFocus).
  hasFocus?: boolean;
  focusDelay?: number;
  inputRef?: RefObject<HTMLInputElement | null>;
  // More on the input, after its own (a combobox's role, onFocus, onKeyDown, type="text").
  inputProps?: SearchInputProps;
  class?: string | undefined;
  onInput: (value: string) => void;
  onEnter?: () => void;
}

const sizeOf = ({ size, isLarge }: SearchFieldProps): "sm" | "md" | "lg" => size ?? (isLarge ? "lg" : "md");

// A field with a magnifying glass that filters as it is typed (docs/ux/maqueta/kit/kit.css .search).
// Replaces the hand-made ones of domain/ProductFinder/ProductFinder.tsx (inputProps isCombobox;
// its phone height of 56 stays in its CSS), domain/SupplierPicker/SupplierPicker.tsx (size sm and the
// fb.css .fb-sp-q touches in its CSS) and features/sell/components/CustomerDialog.tsx (size sm).
const Typed = ({
  props,
  field,
}: {
  props: SearchFieldProps;
  field: RefObject<HTMLInputElement | null>;
}): JSX.Element => {
  const extra = props.inputProps ?? {};
  const common = {
    ref: field,
    value: props.value,
    placeholder: props.placeholder,
    "aria-label": extra.label ?? props.placeholder,
    autocomplete: "off",
    onInput: (event: Event) => props.onInput((event.currentTarget as HTMLInputElement).value),
    onFocus: extra.onFocus,
    onKeyDown: extra.onKeyDown ?? ((event: KeyboardEvent) => event.key === "Enter" && props.onEnter?.()),
  };
  if (extra.isCombobox)
    return <input {...common} role="combobox" aria-expanded={Boolean(extra.isExpanded)} />;
  return <input {...common} type="search" />;
};

export const SearchField = (props: SearchFieldProps): JSX.Element => {
  const own = useRef<HTMLInputElement>(null);
  const ref = props.inputRef ?? own;
  useAutoFocus(ref, Boolean(props.hasFocus), props.focusDelay);
  const size = sizeOf(props);
  return (
    <label class={`${styles.search} ${size === "md" ? "" : styles[size]} ${props.class ?? ""}`}>
      <Icon name="search" size={size === "sm" ? "s" : "m"} class={styles.icon} />
      <Typed props={props} field={ref} />
    </label>
  );
};
