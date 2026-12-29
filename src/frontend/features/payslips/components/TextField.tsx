// CU-26: a field of a form with its label.
import type { ComponentChildren, JSX } from "preact";
import { ErrorText, Field, Input } from "@modules/ui-kit/client/ui/index";
import { tidied } from "../tidied";
import { type Checked, typedProblem } from "../typedProblem";

export interface TextFieldProps {
  id: string;
  label: string;
  value: string;
  maxLength?: number;
  placeholder?: string;
  isOptional?: boolean;
  // An amount or a count: on the right, with the phone's numbers.
  isNumeric?: boolean;
  // A CUIL or CUIT, a day or a month: said under it when it is whole and wrong.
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
const problemIn = (checked: Checked | undefined, value: string): string | null =>
  checked ? typedProblem(checked, value.trim()) : null;

export const TextField = (props: TextFieldProps): JSX.Element => {
  const { id, label, isOptional = false, maxLength = 20, isNumeric, checked, ...input } = props;
  const problem = problemIn(checked, input.value);
  const numeric = isNumeric ? { isNumeric, inputMode: "decimal" as const } : {};
  return (
    <Field label={label} for={id} isOptional={isOptional}>
      <Input
        {...placeholderFor(checked)}
        {...input}
        {...numeric}
        {...{ id, maxLength, isInvalid: problem !== null }}
        // «12122026» is shown as 12/12/2026.
        onLeave={() => checked && input.onInput(tidied(checked, input.value))}
      />
      {problem && <ErrorText>{problem}</ErrorText>}
    </Field>
  );
};
