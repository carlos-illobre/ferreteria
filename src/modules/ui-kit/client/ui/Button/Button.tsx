// A button: its variants, sizes, icon and busy state.
import type { ComponentChildren, JSX } from "preact";
import { dataOf } from "../dataOf/dataOf";
import { Icon, type IconName } from "../Icon/Icon";
import styles from "./Button.module.css";

export interface ButtonProps {
  children?: ComponentChildren;
  variant?: "default" | "primary" | "soft" | "plain" | "danger" | "dangerStrong";
  size?: "sm" | "md" | "lg";
  // Drawn before the children, at the usual icon size for the button's size (lg: "m"; sm, md: "s").
  // It replaces the <Icon> written by hand inside ~60 buttons (features/**, domain/**).
  icon?: IconName | undefined;
  // Only for the rare one that differs (an icon-only md button: "m").
  iconSize?: "s" | "m";
  isIcon?: boolean;
  isBlock?: boolean;
  isBusy?: boolean;
  isDisabled?: boolean;
  label?: string;
  // Shown as a tooltip.
  tip?: string | undefined;
  class?: string | undefined;
  onClick?: (event: MouseEvent) => void;
  // Passed to the element (data-more, data-shortcut…).
  [data: `data-${string}`]: string | boolean | undefined;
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

const iconSizeOf = ({ iconSize, size }: ButtonProps): "s" | "m" => iconSize ?? (size === "lg" ? "m" : "s");

export const Button = (props: ButtonProps): JSX.Element => (
  <button
    type="button"
    class={`${classes(props)} ${props.class ?? ""}`}
    disabled={props.isDisabled}
    aria-label={props.label}
    data-tip={props.tip}
    {...dataOf(props)}
    aria-busy={props.isBusy}
    onClick={props.onClick}
  >
    {props.icon && <Icon name={props.icon} size={iconSizeOf(props)} />}
    {props.children}
    {props.isBusy && <span class={styles.spinner} />}
  </button>
);
