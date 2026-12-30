// A quantity with its «−» and «+».
import { dataOf } from "../dataOf/dataOf";
import type { JSX } from "preact";
import { useLayoutEffect, useRef, useState } from "preact/hooks";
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
  // Off keeps the computer's form on the phone too, only bigger.
  hasPhoneForm?: boolean;
  onStep: (direction: 1 | -1) => void;
  // On the computer, the number can be written too: told as it is typed.
  onType?: (text: string) => void;
  onEnter?: () => void;
  // Passed to the box of the quantity, on the computer (data-shortcut…).
  [data: `data-${string}`]: string | boolean | undefined;
}

interface ShownProps {
  value: string;
  unit: string;
  label: string;
  isPhone: boolean;
  data: Record<string, unknown>;
  box: Pick<StepperProps, "onStep" | "onType" | "onEnter">;
}

// ← and → in its box are «−» and «+» (RF-TE-07), but when the arrows have something else marked.
const stepOf = ({ key, target }: KeyboardEvent): 1 | -1 | null => {
  const around = (target as Element).closest("[role=dialog]") ?? document;
  if (around.querySelector("[data-marked]")) return null;
  return { ArrowLeft: -1 as const, ArrowRight: 1 as const }[key] ?? null;
};

const Box = ({ value, label, data, box }: Omit<ShownProps, "unit" | "isPhone">): JSX.Element => {
  // What is being written, as it is written.
  const [typed, setTyped] = useState<string | null>(null);
  const field = useRef<HTMLInputElement>(null);
  // Changed by «−» or «+» with the cursor in it: what is written next takes the place of the new number.
  useLayoutEffect(() => {
    if (box.onType && typed === null && document.activeElement === field.current) field.current?.select();
  }, [value]);
  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.key === "Enter") box.onEnter?.();
    const step = stepOf(event);
    if (step === null) return;
    event.preventDefault();
    setTyped(null);
    box.onStep(step);
  };
  return (
    <input
      ref={field}
      class={styles.value}
      value={typed ?? value}
      aria-label={label}
      inputMode="decimal"
      readOnly={!box.onType}
      onFocus={() => box.onType && field.current?.select()}
      onBlur={() => setTyped(null)}
      onInput={(event) => {
        setTyped(event.currentTarget.value);
        box.onType?.(event.currentTarget.value);
      }}
      onKeyDown={onKeyDown}
      {...data}
    />
  );
};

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
      <Box {...props} />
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
