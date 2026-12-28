// A step of a calculation: its label and amount; the last one is the result.
import type { ComponentChildren, JSX } from "preact";
import { asButton } from "../asButton/asButton";
import { useFlash } from "../useFlash/useFlash";
import styles from "./StepList.module.css";

export interface StepRowProps {
  label: ComponentChildren;
  amount: ComponentChildren;
  // The result: a highlighted card at the end of the line.
  isTotal?: boolean;
  // Its amount stays visible when the eye hides the numbers.
  isPublic?: boolean;
  tip?: string;
  class?: string | undefined;
  onClick?: () => void;
}

export const StepRow = (props: StepRowProps): JSX.Element => {
  const action = props.onClick ? asButton(props.onClick) : {};
  const flash = useFlash<HTMLElement>(props.amount, "right");
  return (
    <div
      {...action}
      class={`${styles.step} ${props.isTotal ? styles.total : ""} ${props.class ?? ""}`}
      data-tip={props.tip}
    >
      <span>{props.label}</span>
      <b ref={flash} data-keep={props.isPublic ? "" : undefined}>
        {props.amount}
      </b>
    </div>
  );
};
