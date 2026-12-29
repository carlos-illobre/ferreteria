// RF-RS-60: one field of a datum, as its kind is typed or picked.
import type { JSX } from "preact";
import { Field, Segmented, Select } from "@modules/ui-kit/client/ui/index";
import type { DatumField as Asked, FieldKind } from "../datumText";
import { TextField, type TextFieldProps } from "./TextField";

const yesNo = [
  { value: "true", label: "Sí" },
  { value: "false", label: "No" },
];
// How each kind that is typed looks.
const looks: Partial<Record<FieldKind, Partial<TextFieldProps>>> = {
  day: { checked: "day" },
  month: { placeholder: "mm/aaaa" },
  money: { isNumeric: true, affix: "$" },
  percent: { isNumeric: true, suffix: "%" },
  text: { maxLength: 40 },
};

export interface DatumFieldProps {
  field: Asked;
  value: string;
  onInput: (value: string) => void;
}

const YesNo = ({ field: { label }, value, onInput }: DatumFieldProps): JSX.Element => (
  <Field label={label}>
    <Segmented label={label} isBlock options={yesNo} value={value} onChange={onInput} />
  </Field>
);

const Pick = ({ field: { key, label, options = [] }, value, onInput }: DatumFieldProps): JSX.Element => {
  const id = `datum-${key}`;
  return (
    <Field label={label} for={id}>
      <Select id={id} label={label} options={options} value={value} onChange={onInput} />
    </Field>
  );
};

export const DatumField = (props: DatumFieldProps): JSX.Element => {
  const { field, value, onInput } = props;
  const { key, label, kind, isOptional = false } = field;
  if (kind === "yesNo") return <YesNo {...props} />;
  if (kind === "pick") return <Pick {...props} />;
  const look = looks[kind] ?? { isNumeric: true };
  return <TextField {...{ id: `datum-${key}`, label, value, isOptional, onInput, ...look }} />;
};
