import type { ComponentChildren, JSX } from "preact";
import { Help } from "../Help/Help";
import { Icon, type IconName } from "../Icon/Icon";
import styles from "./Stat.module.css";

export interface StatHelp {
  title: string;
  body: ComponentChildren;
  width?: number;
}

export interface StatProps {
  label: ComponentChildren;
  // The number (a CountUp, an Amount…).
  children: ComponentChildren;
  icon?: IconName;
  tone?: "brand" | "error";
  // A line under the number (the change against the last period).
  note?: ComponentChildren;
  // A «?» after the label (reports.html .stat .help-q); the caller leaves it out on the phone.
  help?: StatHelp | undefined;
  class?: string | undefined;
  // With it the card is a button (it opens the detail).
  onClick?: () => void;
}

const Parts = ({ label, children, icon, tone = "brand", note }: StatProps): JSX.Element => (
  <>
    {icon && (
      <span class={`${styles.icon} ${styles[tone]}`}>
        <Icon name={icon} />
      </span>
    )}
    <span>
      <span class={styles.label}>{label}</span>
      <br />
      <span class={styles.value}>{children}</span>
      {note !== undefined && <span class={styles.note}>{note}</span>}
    </span>
  </>
);

// A button can't hold the «?» button: the label is the button and stretches over the card.
const withHelp = (props: StatProps, help: StatHelp): StatProps => ({
  ...props,
  label: (
    <>
      {props.onClick ? (
        <button type="button" class={styles.hit} onClick={props.onClick}>
          {props.label}
        </button>
      ) : (
        props.label
      )}{" "}
      <Help title={help.title} width={help.width}>
        {help.body}
      </Help>
    </>
  ),
});

// A summary card where the number is the task (docs/ux/maqueta/kit/kit.css .stat).
export const Stat = (props: StatProps): JSX.Element => {
  const look = `${styles.stat} ${props.class ?? ""}`;
  if (props.help)
    return (
      <div class={`${look} ${props.onClick ? `${styles.isAction} ${styles.hasHit}` : ""}`}>
        <Parts {...withHelp(props, props.help)} />
      </div>
    );
  if (!props.onClick)
    return (
      <div class={look}>
        <Parts {...props} />
      </div>
    );
  return (
    <button type="button" class={`${look} ${styles.isAction}`} onClick={props.onClick}>
      <Parts {...props} />
    </button>
  );
};
