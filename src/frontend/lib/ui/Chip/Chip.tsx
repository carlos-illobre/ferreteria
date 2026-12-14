import type { ComponentChildren, JSX } from "preact";
import styles from "./Chip.module.css";

export interface ChipProps {
  children: ComponentChildren;
  isSelected?: boolean;
  // How many there are with this option, after its name.
  count?: number | undefined;
  // It opens a list to choose from (the button says what is chosen).
  hasPopup?: boolean;
  class?: string | undefined;
  onClick: (event: MouseEvent) => void;
}

// A filter is pressed or not; a button that opens a list says so instead.
const ariaOf = ({ hasPopup, isSelected }: ChipProps) =>
  hasPopup ? { "aria-haspopup": "listbox" as const } : { "aria-pressed": Boolean(isSelected) };

// A filter option in a round pill; the chosen one is filled (docs/ux/maqueta/kit/kit.css .chip).
export const Chip = (props: ChipProps): JSX.Element => (
  <button
    type="button"
    class={`${styles.chip} ${props.class ?? ""}`}
    {...ariaOf(props)}
    data-selected={props.isSelected || undefined}
    onClick={props.onClick}
  >
    {props.children}
    {props.count !== undefined && <span class={styles.n}>{props.count}</span>}
  </button>
);
