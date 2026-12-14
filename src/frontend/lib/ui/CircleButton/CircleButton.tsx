import type { ComponentChildren, JSX } from "preact";
import { Icon, type IconName } from "../Icon/Icon";
import styles from "./CircleButton.module.css";

export interface CircleButtonProps {
  label: string;
  icon?: IconName;
  children?: ComponentChildren;
  isPressed?: boolean;
  class?: string | undefined;
  onClick: () => void;
}

// The round button of the header (sun and moon, eye, report); its label shows as a tooltip.
export const CircleButton = (props: CircleButtonProps): JSX.Element => (
  <button
    type="button"
    class={`${styles.circle} ${props.class ?? ""}`}
    aria-label={props.label}
    aria-pressed={props.isPressed}
    data-tip={props.label}
    onClick={props.onClick}
  >
    {props.icon ? <Icon name={props.icon} /> : props.children}
  </button>
);
