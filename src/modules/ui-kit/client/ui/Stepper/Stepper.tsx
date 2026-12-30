// A quantity with its «−» and «+».
import { dataOf } from "../dataOf/dataOf";
import type { JSX } from "preact";
import { Icon } from "../Icon/Icon";
import { useFlash } from "../useFlash/useFlash";
import { useViewport } from "../useViewport/useViewport";
import { StepperBox, type StepperBoxProps } from "./StepperBox";
import styles from "./Stepper.module.css";

export interface StepperProps {
  value: string;
  // Without it the place of the unit stays, empty (features/orders LineSheet, OrderLineRow;
  // features/receive ReceivedTable, PhoneLines passed unit="").
  unit?: string;
  label?: string;
  class?: string | undefined;
  // Off keeps the computer's form on the phone too, only bigger.
  hasPhoneForm?: boolean;
  onStep: (direction: 1 | -1) => void;
  // On the computer, the number can be written too: told once, with Enter or on leaving its box.
  onType?: (text: string) => void;
  // What a barcode reader typed in it, which is no quantity.
  onCode?: (code: string) => void;
  onEnter?: () => void;
  // Passed to the box of the quantity, on the computer (data-shortcut…).
  [data: `data-${string}`]: string | boolean | undefined;
}

interface ShownProps extends StepperBoxProps {
  unit: string;
  isPhone: boolean;
}

// The phone flashes its quantity when it changes.
const Shown = ({ unit, isPhone, ...props }: ShownProps): JSX.Element => {
  const flash = useFlash<HTMLSpanElement>(isPhone ? props.value : null, "center");
  if (isPhone)
    return (
      <span ref={flash} class={styles.both} aria-live="polite">
        {props.value} {unit}
      </span>
    );
  return (
    <>
      <StepperBox {...props} />
      <span class={styles.unit}>{unit}</span>
    </>
  );
};

// «− 4 un. +»: the quantity is read inside its control.
// The phone shows value and unit together between bigger buttons.
const classOf = (hasPhoneForm: boolean, extra = ""): string =>
  `${styles.qty} ${hasPhoneForm ? "" : styles.computerForm} ${extra}`;

export const Stepper = ({ label = "Cantidad", hasPhoneForm = true, ...props }: StepperProps): JSX.Element => {
  const isPhone = useViewport().isPhone.value && hasPhoneForm;
  return (
    <span class={classOf(hasPhoneForm, props.class)} data-field="" data-steps>
      <button type="button" class={styles.step} aria-label="Menos" onClick={() => props.onStep(-1)}>
        <Icon name="minus" size="s" />
      </button>
      <Shown
        value={props.value}
        unit={props.unit ?? ""}
        label={label}
        isPhone={isPhone}
        data={dataOf(props)}
        box={props}
      />
      <button type="button" class={styles.step} aria-label="Más" onClick={() => props.onStep(1)}>
        <Icon name="plus" size="s" />
      </button>
    </span>
  );
};
