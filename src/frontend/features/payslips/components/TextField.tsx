// CU-26: a field of a form with its label.
import type { ComponentChildren, JSX } from "preact";
import { Field, Input } from "@modules/ui-kit/client/ui/index";
import { type Checked, tidied } from "../tidied";

export interface TextFieldProps {
  id: string;
  label: string;
  value: string;
  maxLength?: number;
  placeholder?: string;
  isOptional?: boolean;
  // An amount or a count: on the right, with the phone's numbers.
  isNumeric?: boolean;
  // A CUIL or CUIT, a day or a month: how it is written.
  checked?: Checked;
  rows?: number;
  isReadOnly?: boolean;
  affix?: ComponentChildren;
  suffix?: ComponentChildren;
  onInput: (value: string) => void;
}

const placeholders = { taxId: "27-12345678-0", day: "dd/mm/aaaa", month: "mm/aaaa" };
const placeholderFor = (checked: Checked | undefined) =>
  checked ? { placeholder: placeholders[checked] } : {};

export const TextField = (props: TextFieldProps): JSX.Element => {
  const { id, label, isOptional = false, maxLength = 20, isNumeric, checked, ...input } = props;
  const numeric = isNumeric ? { isNumeric, inputMode: "decimal" as const } : {};
  return (
    <Field label={label} for={id} isOptional={isOptional}>
      <Input
        {...placeholderFor(checked)}
        {...input}
        {...numeric}
        {...{ id, maxLength }}
        // «12122026» is shown as 12/12/2026.
        onLeave={() => checked && input.onInput(tidied(checked, input.value))}
      />
    </Field>
  );
};
