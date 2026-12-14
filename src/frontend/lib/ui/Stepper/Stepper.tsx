import type { JSX } from "preact";
import { Icon } from "../Icon/Icon";
import { useViewport } from "../useViewport/useViewport";
import styles from "./Stepper.module.css";

export interface StepperProps {
  value: string;
  unit: string;
  label?: string;
  class?: string | undefined;
  onStep: (direction: 1 | -1) => void;
}

// «− 4 un. +»: the quantity is read inside its control (docs/ux/maqueta/kit/kit.css .qty).
// The phone shows value and unit together between bigger buttons.
export const Stepper = ({
  value,
  unit,
  label = "Cantidad",
  class: className = "",
  onStep,
}: StepperProps): JSX.Element => {
  const isPhone = useViewport().isPhone.value;
  return (
    <span class={`${styles.qty} ${className}`}>
      <button type="button" class={styles.step} aria-label="Menos" onClick={() => onStep(-1)}>
        <Icon name="minus" size="s" />
      </button>
      {isPhone ? (
        <span class={styles.both} aria-live="polite">
          {value} {unit}
        </span>
      ) : (
        <>
          <input class={styles.value} value={value} aria-label={label} readOnly />
          <span class={styles.unit}>{unit}</span>
        </>
      )}
      <button type="button" class={styles.step} aria-label="Más" onClick={() => onStep(1)}>
        <Icon name="plus" size="s" />
      </button>
    </span>
  );
};
