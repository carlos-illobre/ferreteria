// A text input.
import type { ComponentChildren, JSX, RefObject } from "preact";
import { useRef } from "preact/hooks";
import { useAutoFocus } from "../useAutoFocus/useAutoFocus";
import styles from "./Input.module.css";

export interface InputProps {
  value: string;
  id?: string;
  placeholder?: string;
  label?: string;
  // More than one row makes it a multi-line text area.
  rows?: number;
  // A roomier text area (taller, lighter text), for a free message like a report.
  isRoomy?: boolean;
  // Shown inside the field, before the text («$», a search icon).
  affix?: ComponentChildren;
  // Shown inside the field, after the text («%», a unit).
  suffix?: ComponentChildren;
  // The value is not valid: red border and ring.
  isInvalid?: boolean;
  isNumeric?: boolean;
  // The phone's keyboard for it (decimals for quantities).
  inputMode?: "decimal" | "numeric" | undefined;
  // The most characters it takes, the same as whoever receives it: every field says its own (S5 SRV-1).
  maxLength: number;
  // A secret being typed (a service's key): hidden as dots, not spell-checked, and nothing that asks the browser or a
  // password manager to save or fill it (S3 PAN-3).
  isSecret?: boolean;
  // It is read, not typed in.
  isReadOnly?: boolean;
  // A class on the border that holds the affix or suffix.
  groupClass?: string | undefined;
  // The cursor goes in when it shows up (after focusDelay ms): useAutoFocus.
  hasFocus?: boolean;
  focusDelay?: number;
  inputRef?: RefObject<HTMLInputElement | null>;
  onInput: (value: string) => void;
  onEnter?: () => void;
  // The cursor leaves it.
  onLeave?: () => void;
}

const typed =
  (onInput: (value: string) => void) =>
  (event: Event): void =>
    onInput((event.currentTarget as HTMLInputElement).value);

// Enter is handled here, so that it does not also press the button the focus goes back to when
// the layer it saved closes.
const entered =
  (onEnter: (() => void) | undefined) =>
  (event: KeyboardEvent): void => {
    if (event.key !== "Enter" || !onEnter) return;
    event.preventDefault();
    onEnter();
  };

// S3 PAN-3: a key is no password of this site: «off» instead of «new-password», which invites the browser to offer
// saving it, and the marks the common password managers read to leave a field alone.
const secretField = {
  type: "password",
  autoComplete: "off",
  spellcheck: false,
  "data-1p-ignore": "",
  "data-lpignore": "true",
  "data-bwignore": "",
  "data-form-type": "other",
} as const;

const Line = (props: InputProps): JSX.Element => {
  const own = useRef<HTMLInputElement>(null);
  const ref = props.inputRef ?? own;
  useAutoFocus(ref, Boolean(props.hasFocus), props.focusDelay);
  return (
    <input
      ref={ref}
      class={`${styles.input} ${props.isNumeric ? styles.numeric : ""} ${props.isInvalid ? styles.invalid : ""}`}
      {...{ id: props.id, placeholder: props.placeholder, value: props.value }}
      inputMode={props.inputMode}
      maxLength={props.maxLength}
      readOnly={props.isReadOnly}
      {...(props.isSecret ? secretField : {})}
      aria-label={props.label}
      onInput={typed(props.onInput)}
      onKeyDown={entered(props.onEnter)}
      onBlur={props.onLeave}
    />
  );
};

// The field with its affix or suffix inside one border, which carries the invalid look.
const Group = (props: InputProps): JSX.Element => (
  <div
    data-field=""
    class={`${styles.group} ${props.isInvalid ? styles.invalid : ""} ${props.groupClass ?? ""}`}
  >
    {props.affix !== undefined && <span class={styles.affix}>{props.affix}</span>}
    <Line {...props} isInvalid={false} />
    {props.suffix !== undefined && <span class={`${styles.affix} ${styles.end}`}>{props.suffix}</span>}
  </div>
);

const Area = (props: InputProps): JSX.Element => {
  const { id, placeholder, rows, value, maxLength } = props;
  return (
    <textarea
      class={`${styles.input} ${styles.area} ${props.isRoomy ? styles.roomy : ""}`}
      {...{ id, placeholder, rows, value, maxLength }}
      onInput={typed(props.onInput)}
    />
  );
};

export const Input = (props: InputProps): JSX.Element => {
  if ((props.rows ?? 1) > 1) return <Area {...props} />;
  return props.affix === undefined && props.suffix === undefined ? <Line {...props} /> : <Group {...props} />;
};
