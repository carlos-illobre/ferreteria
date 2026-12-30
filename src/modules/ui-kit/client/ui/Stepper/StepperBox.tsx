// The box of a quantity, on the computer: written, it counts with Enter or on leaving it, never digit by digit; and what a
// barcode reader types in it is a code (RF-TE-14).
import type { JSX } from "preact";
import { useLayoutEffect, useRef, useState } from "preact/hooks";
import { createReaderWatch } from "./readerWatch";
import styles from "./Stepper.module.css";

interface BoxActions {
  onStep: (direction: 1 | -1) => void;
  onType?: (text: string) => void;
  onCode?: (code: string) => void;
  onEnter?: () => void;
}
export interface StepperBoxProps {
  value: string;
  label: string;
  data: Record<string, unknown>;
  box: BoxActions;
}

// ← and → in its box are «−» and «+» (RF-TE-07), but when the arrows have something else marked.
const stepOf = ({ key, target }: KeyboardEvent): 1 | -1 | null => {
  const around = (target as Element).closest("[role=dialog]") ?? document;
  if (around.querySelector("[data-marked]")) return null;
  return { ArrowLeft: -1 as const, ArrowRight: 1 as const }[key] ?? null;
};

interface Written {
  text: string | null;
  write: (text: string | null) => void;
  // What was written, if anything, counts now.
  save: () => void;
  // Read at once, before it is drawn.
  now: () => string | null;
}
const useWritten = (onType: BoxActions["onType"]): Written => {
  const [text, setText] = useState<string | null>(null);
  const kept = useRef<string | null>(null);
  const write = (next: string | null): void => {
    kept.current = next;
    setText(next);
  };
  const save = (): void => {
    const written = kept.current;
    if (written === null) return;
    write(null);
    onType?.(written);
  };
  // Its window closed with the cursor in it: that is leaving it too.
  const last = useRef(save);
  last.current = save;
  useLayoutEffect(() => () => last.current(), []);
  return { text, write, save, now: () => kept.current };
};

const useKeys = (box: BoxActions, { write, save, now }: Written): ((event: KeyboardEvent) => void) => {
  const watch = useRef(createReaderWatch());
  // Whether the key was a reader's.
  const read = (event: KeyboardEvent): boolean => {
    const reading = box.onType && watch.current(event, now());
    if (!reading) return false;
    event.preventDefault();
    write(reading.before);
    if (reading.code === null) return true;
    save();
    box.onCode?.(reading.code);
    return true;
  };
  const go = (event: KeyboardEvent): void => {
    const step = stepOf(event);
    if (step === null) return;
    event.preventDefault();
    save();
    box.onStep(step);
  };
  return (event) => {
    if (read(event)) return;
    // ↑ and ↓ take the mark somewhere else, though the cursor stays.
    if (/^(Enter|Arrow(Up|Down))$/.test(event.key)) save();
    if (event.key === "Enter") box.onEnter?.();
    else go(event);
  };
};

export const StepperBox = ({ value, label, data, box }: StepperBoxProps): JSX.Element => {
  const written = useWritten(box.onType);
  const field = useRef<HTMLInputElement>(null);
  const isWriting = written.text !== null;
  // A new number with the cursor in it: what is written next takes its place.
  useLayoutEffect(() => {
    if (box.onType && !isWriting && document.activeElement === field.current) field.current?.select();
  }, [value, isWriting]);
  return (
    <input
      ref={field}
      class={styles.value}
      value={written.text ?? value}
      aria-label={label}
      inputMode="decimal"
      readOnly={!box.onType}
      onFocus={() => box.onType && field.current?.select()}
      onBlur={written.save}
      onInput={(event) => written.write(event.currentTarget.value)}
      onKeyDown={useKeys(box, written)}
      {...data}
    />
  );
};
