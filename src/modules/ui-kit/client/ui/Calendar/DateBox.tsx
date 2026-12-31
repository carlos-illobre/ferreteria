// docs/ux/lineamientos.md «Fechas», RF-GE-16: the box of a date: it is typed, and a click opens the calendar next to it, which what is
// typed moves; ↓ goes into it. On the phone a tap opens it in a sheet, with its own box to type.
import type { JSX, RefObject } from "preact";
import { useLayoutEffect, useRef, useState } from "preact/hooks";
import { ErrorText } from "../ErrorText/ErrorText";
import { Icon } from "../Icon/Icon";
import { Input } from "../Input/Input";
import { useViewport } from "../useViewport/useViewport";
import type { CalendarProps } from "./Calendar";
import { chosenDate, type DateKind, dateKinds } from "./dateKinds";
import { type Opening, useOpening } from "./useOpening";
import styles from "./DateBox.module.css";

export interface DateBoxProps extends Pick<CalendarProps, "today" | "min" | "max" | "quick"> {
  kind: DateKind;
  // What is typed; with the cursor out, `idleText` instead.
  text: string;
  idleText?: string | undefined;
  // What the date is («Vence»): read aloud, and the sheet's title on the phone.
  label: string;
  id?: string | undefined;
  isInvalid: boolean;
  // Why: in the calendar, which covers what the screen says.
  problem?: string | null | undefined;
  // What says it on the screen.
  problemId?: string | undefined;
  // Always filled in: a quieter look.
  isQuiet?: boolean;
  onInput: (typed: string) => void;
  onLeave: () => void;
  onPick: (iso: string) => void;
}

// Long enough for what anybody types; the reading decides.
const MAX_LENGTH = 20;

interface Box extends Opening {
  props: DateBoxProps;
  input: RefObject<HTMLInputElement | null>;
  isPhone: boolean;
  // What was typed counts, and the calendar goes.
  finish: () => void;
}

const useBox = (props: DateBoxProps): Box => {
  const opening = useOpening();
  const finish = (): void => {
    props.onLeave();
    opening.open("closed");
  };
  return {
    ...{ ...opening, props, finish },
    input: useRef<HTMLInputElement>(null),
    isPhone: useViewport().isPhone.value,
  };
};

const Why = ({ problem }: Pick<DateBoxProps, "problem">): JSX.Element | null =>
  problem ? <ErrorText>{problem}</ErrorText> : null;

// The keyboard of the phone would cover the calendar, so the box to type is in its sheet.
const SheetInput = ({ props, finish }: Box): JSX.Element => (
  <>
    <Input
      label={props.kind === "day" ? "Escribir la fecha" : "Escribir el mes"}
      {...{ value: props.text, placeholder: dateKinds[props.kind].placeholder, maxLength: MAX_LENGTH }}
      {...{ isInvalid: props.isInvalid, onInput: props.onInput, onLeave: props.onLeave, onEnter: finish }}
    />
    <Why {...props} />
  </>
);

const BoxCalendar = (box: Box): JSX.Element | null => {
  const { props, input, isPhone, opened, Picker, open } = box;
  if (opened === "closed" || !Picker || !input.current) return null;
  const { kind, text, label, today, min, max, quick, onPick } = props;
  const close = (): void => {
    if (isPhone) return box.finish();
    // The cursor comes back from the calendar.
    if (opened === "inside") input.current?.focus({ preventScroll: true });
    open("closed");
  };
  // From the box, the cursor goes on to the next one, as with any Tab.
  const onTab = (event: KeyboardEvent): void => {
    if (event.shiftKey) event.preventDefault();
    close();
  };
  return (
    <Picker
      {...{ kind, today, min, max, quick, onPick, onClose: close, anchor: input.current }}
      value={chosenDate(kind, text, { min, max })}
      hasFocus={opened === "inside"}
      {...(isPhone ? { title: label, typed: <SheetInput {...box} /> } : { typed: <Why {...props} />, onTab })}
    />
  );
};

const onKeyOf =
  ({ opened, open, finish }: Box) =>
  (event: KeyboardEvent): void => {
    if (event.key === "Tab") return open("closed");
    const act = { ArrowDown: () => open("inside"), Enter: opened !== "closed" && finish }[event.key];
    if (!act) return;
    event.preventDefault();
    act();
  };

// The first click takes all of it, to type over it; the next ones place the cursor.
const onClickOf =
  ({ opened, open, isPhone, input }: Box) =>
  (): void => {
    if (opened !== "closed") return;
    if (!isPhone) input.current?.select();
    open(isPhone ? "inside" : "beside");
  };

const classOf = ({ props, opened }: Box): string =>
  [
    styles.input,
    props.isQuiet && styles.isQuiet,
    opened !== "closed" && styles.isOpen,
    props.isInvalid && styles.isInvalid,
  ]
    .filter(Boolean)
    .join(" ");

export const DateBox = (props: DateBoxProps): JSX.Element => {
  const box = useBox(props);
  const [isIn, setIn] = useState(false);
  // Coming in with Tab, what is typed goes over the date: writing it another way loses what the browser had taken.
  useLayoutEffect(() => {
    if (isIn) box.input.current?.select();
  }, [isIn]);
  const { kind, text, idleText = text, label, isInvalid } = props;
  return (
    <span class={styles.wrap}>
      <input
        ref={box.input}
        {...{ id: props.id, class: classOf(box), value: isIn ? text : idleText, maxLength: MAX_LENGTH }}
        placeholder={dateKinds[kind].placeholder}
        autoComplete="off"
        inputMode={box.isPhone ? "none" : undefined}
        {...{
          "aria-label": label,
          "aria-haspopup": "dialog",
          // Esc is of the calendar first.
          "aria-expanded": box.opened !== "closed" && box.Picker !== null,
          "aria-invalid": isInvalid,
          "aria-describedby": props.problemId,
        }}
        onInput={(event) => props.onInput(event.currentTarget.value)}
        onFocus={() => setIn(true)}
        onBlur={() => {
          setIn(false);
          props.onLeave();
        }}
        // On the phone the cursor stays out, and so does its keyboard.
        onMouseDown={(event) => box.isPhone && event.preventDefault()}
        onClick={onClickOf(box)}
        onKeyDown={onKeyOf(box)}
      />
      <span class={styles.icon}>
        <Icon name="calendar" size="s" />
      </span>
      <BoxCalendar {...box} />
    </span>
  );
};
