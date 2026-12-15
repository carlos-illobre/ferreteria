import type { JSX } from "preact";
import { useRef } from "preact/hooks";
import { formatThousands } from "../../format/formatThousands";
import { parseMoney } from "../../format/parseMoney";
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
}

const textOf = (value: number | null): string => (value === null ? "" : formatThousands(value));

// An amount in pesos that keeps its thousands dots while it is typed, with the phone's number keyboard
// (docs/ux/maqueta/kit/kit.css .input-group with «$»). Replaces the hand-made amounts of
// features/customers/components/PayForm.tsx (max: the debt), features/expenses/components/CostForm.tsx
// (placeholder "0"), features/invoices/components/InvoiceReview.tsx (label «Total») and
// features/sell/components/ManualPriceDialog.tsx (which lacked inputMode and the live dots).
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
      onInput={typed}
    />
  );
};
