// CU-26: a field of a form with its label.
import type { ComponentChildren, JSX } from "preact";
import { Field, Input } from "@modules/ui-kit/client/ui/index";

export interface TextFieldProps {
  id: string;
  label: string;
  value: string;
  maxLength?: number;
  placeholder?: string;
  isOptional?: boolean;
  // An amount or a count: on the right, with the phone's numbers.
  isNumeric?: boolean;
  // A CUIL or CUIT: how it is written.
  checked?: "taxId";
  rows?: number;
  isReadOnly?: boolean;
  affix?: ComponentChildren;
  suffix?: ComponentChildren;
  onInput: (value: string) => void;
}

const placeholders = { taxId: "27-12345678-0" };
const placeholderFor = (checked: TextFieldProps["checked"]) =>
  checked ? { placeholder: placeholders[checked] } : {};

export const TextField = (props: TextFieldProps): JSX.Element => {
  const { id, label, isOptional = false, maxLength = 20, isNumeric, checked, ...input } = props;
  const numeric = isNumeric ? { isNumeric, inputMode: "decimal" as const } : {};
  return (
    <Field label={label} for={id} isOptional={isOptional}>
      <Input {...placeholderFor(checked)} {...input} {...numeric} {...{ id, maxLength }} />
    </Field>
  );
};
