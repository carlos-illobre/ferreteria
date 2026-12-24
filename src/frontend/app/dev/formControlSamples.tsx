// Dev gallery: the form pieces that choose (reason, supplier, markup, place and minimum).
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { DecisionButtons, Field, FieldRow, Input, MoneyInput } from "@modules/ui-kit/client/ui/index";
import { ReasonPicker } from "@domain/ReasonPicker/ReasonPicker";
import { textLimits } from "@shared/bounds/textLimits";

const noop = (): void => undefined;

const ReasonSample = ({ first }: { first: string }): JSX.Element => {
  const [reason, setReason] = useState(first);
  const [other, setOther] = useState("");
  return (
    <ReasonPicker
      reasons={["Rota", "Vencida", "Uso interno", "Otro"]}
      reason={reason}
      other={other}
      otherId="sample-why"
      otherLabel="¿Por qué?"
      otherPlaceholder="Por ejemplo: muestra para un cliente"
      onPick={setReason}
      onOther={setOther}
    />
  );
};

// Write-off: the reason, chosen and «Otro» (as in /count «Dar de baja»).
export const ReasonPickerSample = (): JSX.Element => <ReasonSample first="Rota" />;
export const ReasonOtherSample = (): JSX.Element => <ReasonSample first="Otro" />;

// Customer: how much is paid (as in /customer/la).
export const MoneyInputSample = (): JSX.Element => {
  const [value, setValue] = useState<number | null>(464779);
  return <MoneyInput value={value} label="Cuánto paga" max={464779} onChange={setValue} />;
};

// Feedback: a pending report (as in /feedback).
export const DecisionSample = (): JSX.Element => (
  <DecisionButtons
    mainLabel="Marcar hecho"
    otherLabel="Descartar"
    mainIcon="check"
    onMain={noop}
    onOther={noop}
  />
);

// Expenses, new cost: two fields in a row, one optional.
export const FieldRowSample = (): JSX.Element => {
  const [name, setName] = useState("");
  return (
    <FieldRow>
      <Field label="Qué fue" for="sample-name">
        <Input
          id="sample-name"
          maxLength={textLimits.costName}
          value={name}
          placeholder="Ej.: Gas"
          onInput={setName}
        />
      </Field>
      <Field label="Descripción" isOptional for="sample-description">
        <Input id="sample-description" maxLength={textLimits.customerDescription} value="" onInput={noop} />
      </Field>
    </FieldRow>
  );
};
