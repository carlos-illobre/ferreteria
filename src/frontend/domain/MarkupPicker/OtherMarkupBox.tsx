// RF-PR-02: the box of «Otro», any whole % from 0 to 1000. Enter or «Usar» applies it; anything else says why and applies
// nothing (RF-GE-14).
import type { JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { privacy } from "@lib/privacy/privacy";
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

// RF-PR-12: with the eye on, the saved one is not shown; what is typed now is.
const useText = (value: number | null) => {
  const [typed, setText] = useState<string | null>(null);
  const isCovered = value !== null && privacy.isPrivate.value;
  const saved = isCovered ? "" : String(value ?? "");
  return { text: typed ?? saved, setText, isCovered };
};

export const OtherMarkupBox = ({ value, label, focusDelay, onChange }: OtherMarkupBoxProps): JSX.Element => {
  const { text, setText, isCovered } = useText(value);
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
            {...(isCovered && { placeholder: "**" })}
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
