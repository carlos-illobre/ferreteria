// A text input.
import type { ComponentChildren, JSX, RefObject } from "preact";
import { useContext, useRef } from "preact/hooks";
import { FormContext } from "../FormCheck/FormContext";
import { useBoxProblem } from "../FormCheck/useBoxProblem";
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
  // The main box of its screen: with the arrows on, the cursor is in it when the screen opens.
  isMain?: true;
  inputRef?: RefObject<HTMLInputElement | null>;
  onInput: (value: string) => void;
  onEnter?: () => void;
  // Enter saves the form it is in, as its main button: with something missing or wrong, it says it (RF-GE-14).
  onSave?: (() => void) | undefined;
  // The cursor leaves it.
  onLeave?: () => void;
}

type BoxProps = InputProps & { problemId: string | undefined };

const look = (...names: (string | false | undefined)[]): string =>
  [styles.input, ...names].filter(Boolean).join(" ");
const invalidLook = ({ isInvalid }: InputProps): string | undefined =>
  isInvalid ? styles.invalid : undefined;
const said = ({ isInvalid, problemId }: BoxProps) => ({
  "aria-invalid": isInvalid,
  "aria-describedby": problemId,
});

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

// isBare: the frame around it is the one marked.
const Line = (props: BoxProps & { isBare?: boolean }): JSX.Element => {
  const own = useRef<HTMLInputElement>(null);
  const ref = props.inputRef ?? own;
  useAutoFocus(ref, Boolean(props.hasFocus), props.focusDelay);
  return (
    <input
      ref={ref}
      class={look(props.isNumeric && styles.numeric, !props.isBare && invalidLook(props))}
      {...{ id: props.id, placeholder: props.placeholder, value: props.value }}
      inputMode={props.inputMode}
      maxLength={props.maxLength}
      readOnly={props.isReadOnly}
      {...(props.isSecret ? secretField : {})}
      aria-label={props.label}
      data-main-box={props.isMain}
      {...said(props)}
      onInput={typed(props.onInput)}
      onKeyDown={entered(props.onEnter)}
      onBlur={props.onLeave}
    />
  );
};

// The field with its affix or suffix inside one border, which carries the invalid look.
const Group = (props: BoxProps): JSX.Element => (
  <div
    data-field=""
    class={`${styles.group} ${props.isInvalid ? styles.invalid : ""} ${props.groupClass ?? ""}`}
  >
    {props.affix !== undefined && <span class={styles.affix}>{props.affix}</span>}
    <Line {...props} isBare />
    {props.suffix !== undefined && <span class={`${styles.affix} ${styles.end}`}>{props.suffix}</span>}
  </div>
);

const Area = (props: BoxProps): JSX.Element => {
  const { id, placeholder, rows, value, maxLength } = props;
  return (
    <textarea
      class={look(styles.area, props.isRoomy && styles.roomy, invalidLook(props))}
      {...{ id, placeholder, rows, value, maxLength }}
      {...said(props)}
      onInput={typed(props.onInput)}
    />
  );
};

const formOf = ({ rows = 1, affix, suffix }: InputProps) => {
  if (rows > 1) return Area;
  return affix === undefined && suffix === undefined ? Line : Group;
};

const useSave = (onSave: (() => void) | undefined): Pick<InputProps, "onEnter"> => {
  const form = useContext(FormContext);
  return onSave ? { onEnter: () => (form?.problems.length ? form.try() : onSave()) } : {};
};

// In a form that is checked, its problem marks it and is read with it.
export const Input = (props: InputProps): JSX.Element => {
  const problem = useBoxProblem(props.id);
  const save = useSave(props.onSave);
  const Form = formOf(props);
  return (
    <Form {...props} {...save} isInvalid={props.isInvalid || problem !== null} problemId={problem?.id} />
  );
};
