// RF-RS-60: one field of a datum, as its kind is typed or picked.
import type { JSX } from "preact";
import { Field, Segmented, Select } from "@modules/ui-kit/client/ui/index";
import { datumBoxId } from "../datumProblems";
import type { DatumField as Asked, FieldKind } from "../datumText";
import { AmountField } from "./AmountField";
import { TextField, type TextFieldProps } from "./TextField";

const yesNo = [
  { value: "true", label: "Sí" },
  { value: "false", label: "No" },
];
// How each kind that is typed looks.
const looks: Partial<Record<FieldKind, Partial<TextFieldProps>>> = {
  day: { checked: "day" },
  month: { checked: "month" },
  money: { isNumeric: true, affix: "$" },
  percent: { isNumeric: true, suffix: "%" },
  text: { maxLength: 40 },
};

export interface DatumFieldProps {
  field: Asked;
  value: string;
  onInput: (value: string) => void;
}

const YesNo = ({ field: { key, label }, value, onInput }: DatumFieldProps): JSX.Element => (
  <Field label={label} for={datumBoxId(key)}>
    <Segmented id={datumBoxId(key)} label={label} isBlock options={yesNo} value={value} onChange={onInput} />
  </Field>
);

const Pick = ({ field: { key, label, options = [] }, value, onInput }: DatumFieldProps): JSX.Element => {
  const id = datumBoxId(key);
  return (
    <Field label={label} for={id}>
      <Select id={id} label={label} options={options} value={value} onChange={onInput} />
    </Field>
  );
};

const Typed = ({ field, value, onInput }: DatumFieldProps): JSX.Element => {
  const { key, label, kind, isOptional = false } = field;
  const look = looks[kind] ?? { isNumeric: true };
  const Piece = kind === "money" ? AmountField : TextField;
  return <Piece {...{ id: datumBoxId(key), label, value, isOptional, onInput, ...look }} />;
};

export const DatumField = (props: DatumFieldProps): JSX.Element => {
  const { kind } = props.field;
  if (kind === "yesNo") return <YesNo {...props} />;
  return kind === "pick" ? <Pick {...props} /> : <Typed {...props} />;
};
