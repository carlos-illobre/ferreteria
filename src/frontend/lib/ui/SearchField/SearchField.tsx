import type { JSX } from "preact";
import { Icon } from "../Icon/Icon";
import styles from "./SearchField.module.css";

export interface SearchFieldProps {
  value: string;
  placeholder: string;
  // The big one at the top of a screen (kit.css .search.lg).
  isLarge?: boolean;
  class?: string | undefined;
  onInput: (value: string) => void;
  onEnter?: () => void;
}

// A field with a magnifying glass that filters as it is typed (docs/ux/maqueta/kit/kit.css .search).
export const SearchField = (props: SearchFieldProps): JSX.Element => (
  <label class={`${styles.search} ${props.isLarge ? styles.lg : ""} ${props.class ?? ""}`}>
    <Icon name="search" class={styles.icon} />
    <input
      type="search"
      value={props.value}
      placeholder={props.placeholder}
      aria-label={props.placeholder}
      autocomplete="off"
      onInput={(event) => props.onInput(event.currentTarget.value)}
      onKeyDown={(event) => event.key === "Enter" && props.onEnter?.()}
    />
  </label>
);
