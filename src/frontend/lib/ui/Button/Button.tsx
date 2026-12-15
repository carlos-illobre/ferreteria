import type { ComponentChildren, JSX } from "preact";
import styles from "./Button.module.css";

export interface ButtonProps {
  children?: ComponentChildren;
  variant?: "default" | "primary" | "soft" | "plain" | "danger" | "dangerStrong";
  size?: "sm" | "md" | "lg";
  isIcon?: boolean;
  isBlock?: boolean;
  isBusy?: boolean;
  isDisabled?: boolean;
  label?: string;
  // Shown as a tooltip (the mockup never shows the browser one).
  tip?: string | undefined;
  class?: string | undefined;
  onClick?: (event: MouseEvent) => void;
}

const flags = (props: ButtonProps): [boolean | undefined, string | undefined][] => [
  [props.size === "sm", styles.sm],
  [props.size === "lg", styles.lg],
  [props.isIcon, styles.icon],
  [props.isBlock, styles.block],
  [props.isBusy, styles.isBusy],
];

const classes = (props: ButtonProps): string =>
  [
    styles.btn,
    styles[props.variant ?? "default"],
    ...flags(props).map(([isOn, name]) => (isOn ? name : "")),
  ].join(" ");

export const Button = (props: ButtonProps): JSX.Element => (
  <button
    type="button"
    class={`${classes(props)} ${props.class ?? ""}`}
    disabled={props.isDisabled}
    aria-label={props.label}
    data-tip={props.tip}
    aria-busy={props.isBusy}
    onClick={props.onClick}
  >
    {props.children}
    {props.isBusy && <span class={styles.spinner} />}
  </button>
);
