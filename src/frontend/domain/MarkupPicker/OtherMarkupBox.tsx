// RF-PR-02: the box of «Otro», any whole % from 0 to 1000. Enter or «Usar» applies it; anything else says why and applies
// nothing (RF-GE-14).
import type { JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { Field, FormButton, FormCheck, Input } from "@modules/ui-kit/client/ui/index";
import { textLimits } from "@shared/bounds/textLimits";
import { typedMarkup } from "@shared/sell/typedMarkup";
import styles from "./OtherMarkupBox.module.css";

export interface OtherMarkupBoxProps {
  // The one there is now when it is none of the options; null: the box starts empty.
  value: number | null;
  label: string;
  // It is all there is in its window: the cursor goes in once it settles (after so many ms).
  focusDelay?: number;
  onChange: (markup: number) => void;
}

const id = "other-markup";
const problem = { id, name: "el porcentaje" };
const wrong = "Tiene que ser un número entero de 0 a 1000.";

const problemsOf = (text: string) => {
  if (typedMarkup(text) !== null) return [];
  return [text.trim() ? { ...problem, wrong } : problem];
};

export const OtherMarkupBox = ({ value, label, focusDelay, onChange }: OtherMarkupBoxProps): JSX.Element => {
  const [text, setText] = useState(value === null ? "" : String(value));
  const box = useRef<HTMLInputElement>(null);
  const hasFocus = focusDelay !== undefined;
  // What is typed takes the place of what there was.
  useEffect(() => {
    if (hasFocus) box.current?.select();
  }, []);
  const save = (): void => {
    const markup = typedMarkup(text);
    if (markup !== null) onChange(markup);
  };
  return (
    <FormCheck problems={problemsOf(text)}>
      <Field label={label} for={id}>
        <span class={styles.row}>
          <Input
            {...{ id, hasFocus, value: text, onInput: setText, onSave: save, inputRef: box }}
            {...(hasFocus && { focusDelay })}
            suffix="%"
            inputMode="numeric"
            maxLength={textLimits.number}
          />
          <FormButton isLineless onSave={save}>
            Usar
          </FormButton>
        </span>
      </Field>
    </FormCheck>
  );
};
