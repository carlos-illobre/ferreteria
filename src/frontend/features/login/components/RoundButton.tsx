// CU-01
// A big round button with its label under it (the phone's entry).
import type { CSSProperties, JSX } from "preact";
import { Icon, useAfterDelay, type IconName } from "@modules/ui-kit/client/ui/index";
import styles from "./RoundButton.module.css";

export interface RoundButtonProps {
  look: "finger" | "code";
  icon: IconName;
  label: string;
  description: string;
  isBusy?: boolean;
  class?: string | undefined;
  style?: CSSProperties | undefined;
  onClick: () => void;
}

export const RoundButton = (props: RoundButtonProps): JSX.Element => {
  const isLate = useAfterDelay(Boolean(props.isBusy));
  return (
    <button
      type="button"
      class={`${styles.round} ${styles[props.look]} ${isLate ? styles.isBusy : ""} ${props.class ?? ""}`}
      style={props.style}
      aria-busy={props.isBusy}
      onClick={props.onClick}
    >
      <span class={styles.c}>
        <Icon name={props.icon} size="xl" />
      </span>
      <span class={styles.label}>{props.label}</span>
      <span class={styles.desc}>{props.description}</span>
    </button>
  );
};
