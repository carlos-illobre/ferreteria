import type { JSX } from "preact";
import { Icon } from "../Icon/Icon";
import { useFlash } from "../useFlash/useFlash";
import { useViewport } from "../useViewport/useViewport";
import styles from "./Stepper.module.css";

export interface StepperProps {
  value: string;
  // Without it the place of the unit stays, empty (features/orders LineSheet, OrderLineRow;
  // features/receive ReceivedTable, PhoneLines passed unit="").
  unit?: string;
  label?: string;
  class?: string | undefined;
  // Off keeps the computer's form on the phone too (kit.css body.phone .qty), only bigger.
  hasPhoneForm?: boolean;
  onStep: (direction: 1 | -1) => void;
}

interface ShownProps {
  value: string;
  unit: string;
  label: string;
  isPhone: boolean;
}

// The phone flashes its quantity when it changes (docs/ux/maqueta/phone/sell .ph-qty .v).
const Shown = ({ value, unit, label, isPhone }: ShownProps): JSX.Element => {
  const flash = useFlash<HTMLSpanElement>(isPhone ? value : null, "center");
  if (isPhone)
    return (
      <span ref={flash} class={styles.both} aria-live="polite">
        {value} {unit}
      </span>
    );
  return (
    <>
      <input class={styles.value} value={value} aria-label={label} readOnly />
      <span class={styles.unit}>{unit}</span>
    </>
  );
};

// «− 4 un. +»: the quantity is read inside its control (docs/ux/maqueta/kit/kit.css .qty).
// The phone shows value and unit together between bigger buttons.
const classOf = (hasPhoneForm: boolean, extra = ""): string =>
  `${styles.qty} ${hasPhoneForm ? "" : styles.kit} ${extra}`;

export const Stepper = ({ label = "Cantidad", hasPhoneForm = true, ...props }: StepperProps): JSX.Element => {
  const isPhone = useViewport().isPhone.value && hasPhoneForm;
  return (
    <span class={classOf(hasPhoneForm, props.class)}>
      <button type="button" class={styles.step} aria-label="Menos" onClick={() => props.onStep(-1)}>
        <Icon name="minus" size="s" />
      </button>
      <Shown value={props.value} unit={props.unit ?? ""} label={label} isPhone={isPhone} />
      <button type="button" class={styles.step} aria-label="Más" onClick={() => props.onStep(1)}>
        <Icon name="plus" size="s" />
      </button>
    </span>
  );
};
