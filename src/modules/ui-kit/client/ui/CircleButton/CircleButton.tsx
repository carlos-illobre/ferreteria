// The round button of the header (sun and moon, eye, report); its label shows as a tooltip.
import { dataOf } from "../dataOf/dataOf";
import type { ComponentChildren, JSX } from "preact";
import { Icon, type IconName } from "../Icon/Icon";
import buttonStyles from "../Button/Button.module.css";
import styles from "./CircleButton.module.css";

export interface CircleButtonProps {
  label: string;
  icon?: IconName;
  children?: ComponentChildren;
  isPressed?: boolean;
  // Button's busy state: its spinner in place of the icon, and taps ignored. A capture of the screen taken
  // meanwhile shows the icon (lib/image/captureMarks).
  isBusy?: boolean;
  class?: string | undefined;
  onClick: () => void;
  // Passed to the element (data-shortcut…).
  [data: `data-${string}`]: string | boolean | undefined;
}

const content = (props: CircleButtonProps): ComponentChildren =>
  props.icon ? <Icon name={props.icon} /> : props.children;

export const CircleButton = (props: CircleButtonProps): JSX.Element => (
  <button
    type="button"
    class={`${styles.circle} ${props.isBusy ? buttonStyles.isBusy : ""} ${props.class ?? ""}`}
    aria-label={props.label}
    aria-pressed={props.isPressed}
    aria-busy={props.isBusy}
    data-tip={props.label}
    {...dataOf(props)}
    onClick={props.onClick}
  >
    {props.isBusy ? (
      <>
        <span class={styles.isHidden} data-capture="restore">
          {content(props)}
        </span>
        <span class={buttonStyles.spinner} data-capture="skip" />
      </>
    ) : (
      content(props)
    )}
  </button>
);
