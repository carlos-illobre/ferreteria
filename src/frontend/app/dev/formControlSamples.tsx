import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { DecisionButtons, Field, FieldRow, Input, MoneyInput } from "@lib/ui/index";
import { ReasonPicker } from "@domain/ReasonPicker/ReasonPicker";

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

// docs/ux/maqueta fb.js FB.baja: the reason, chosen and «Otro» (compare with /count «Dar de baja»).
export const ReasonPickerSample = (): JSX.Element => <ReasonSample first="Rota" />;
export const ReasonOtherSample = (): JSX.Element => <ReasonSample first="Otro" />;

// docs/ux/maqueta/desktop/customer: how much is paid (compare with /customer/la).
export const MoneyInputSample = (): JSX.Element => {
  const [value, setValue] = useState<number | null>(464779);
  return <MoneyInput value={value} label="Cuánto paga" max={464779} onChange={setValue} />;
};

// docs/ux/maqueta/desktop/feedback: a pending report (compare with /feedback).
export const DecisionSample = (): JSX.Element => (
  <DecisionButtons
    mainLabel="Marcar hecho"
    otherLabel="Descartar"
    mainIcon="check"
    onMain={noop}
    onOther={noop}
  />
);

// docs/ux/maqueta/desktop/expenses addCost: two fields in a row, one optional.
export const FieldRowSample = (): JSX.Element => {
  const [name, setName] = useState("");
  return (
    <FieldRow>
      <Field label="Qué fue" for="sample-name">
        <Input id="sample-name" value={name} placeholder="Ej.: Gas" onInput={setName} />
      </Field>
      <Field label="Descripción" isOptional for="sample-description">
        <Input id="sample-description" value="" onInput={noop} />
      </Field>
    </FieldRow>
  );
};
