// RF-RS-60: one field of a datum, as its kind is typed or picked.
import type { JSX } from "preact";
import { yesNo } from "@modules/ui-kit/client/ui/AnswerRow/yesNo";
import { Field, Segmented, Select } from "@modules/ui-kit/client/ui/index";
import { datumBoxId } from "../datumProblems";
import type { DatumField as Asked, FieldKind } from "../datumText";
import { AmountField } from "./AmountField";
import { DateTextField, type DateTextFieldProps } from "./DateTextField";
import { TextField, type TextFieldProps } from "./TextField";

// How each kind that is typed looks.
const looks: Partial<Record<FieldKind, Partial<TextFieldProps>>> = {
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
    <Segmented
      id={datumBoxId(key)}
      label={label}
      isBlock
      options={yesNo.options}
      value={value}
      onChange={onInput}
    />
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

const Dated = ({
  field,
  kind,
  value,
  onInput,
}: DatumFieldProps & Required<Pick<DateTextFieldProps, "kind">>): JSX.Element => {
  const { key, label, isOptional = false } = field;
  return <DateTextField {...{ kind, id: datumBoxId(key), label, isOptional, value, onInput }} />;
};

export const DatumField = (props: DatumFieldProps): JSX.Element => {
  const { kind } = props.field;
  if (kind === "day" || kind === "month") return <Dated {...props} kind={kind} />;
  if (kind === "yesNo") return <YesNo {...props} />;
  return kind === "pick" ? <Pick {...props} /> : <Typed {...props} />;
};
