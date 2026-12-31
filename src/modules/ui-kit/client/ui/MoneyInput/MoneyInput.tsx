// An amount in pesos that keeps its thousands dots while it is typed, with the phone's number keyboard.
import type { JSX } from "preact";
import { useRef } from "preact/hooks";
import { formatThousands } from "@modules/es-ar/shared/formatThousands";
import { parseMoney } from "@modules/es-ar/shared/parseMoney";
import { Input } from "../Input/Input";

export interface MoneyInputProps {
  // Whole pesos; null while it is empty.
  value: number | null;
  id?: string;
  label?: string;
  placeholder?: string;
  // Never more than this (what is owed).
  max?: number | undefined;
  affix?: string;
  isInvalid?: boolean;
  hasFocus?: boolean;
  onChange: (value: number | null) => void;
  onEnter?: () => void;
  onSave?: () => void;
}

// Whole pesos with their dots («999.999.999.999»).
const longest = 15;

const textOf = (value: number | null): string => (value === null ? "" : formatThousands(value));

export const MoneyInput = ({ value, max, affix = "$", onChange, ...props }: MoneyInputProps): JSX.Element => {
  const field = useRef<HTMLInputElement>(null);
  const typed = (text: string): void => {
    const pesos = parseMoney(text);
    const next = pesos === null || max === undefined ? pesos : Math.min(max, pesos);
    // A letter, or a value over the max, changes nothing the render would write back: undo it here.
    const shown = textOf(next);
    if (field.current && field.current.value !== shown) field.current.value = shown;
    onChange(next);
  };
  return (
    <Input
      {...props}
      inputRef={field}
      value={textOf(value)}
      affix={affix}
      isNumeric
      inputMode="numeric"
      maxLength={longest}
      onInput={typed}
    />
  );
};
