// CU-15 RF-RE-03 RNF-08 RF-GE-07 RF-GE-08 RF-GE-09
import type { JSX } from "preact";
import { Check, DateField, Field, FieldRow, Input, MoneyInput, Stack } from "@modules/ui-kit/client/ui/index";
import { ReceiptUpload } from "@domain/ReceiptUpload/ReceiptUpload";
import { readReceipt } from "../api";
import type { CostFormState } from "../costForm";
import { useExpenses } from "../useExpenses";
import { CategoryChips } from "./CategoryChips";
import { textLimits } from "@shared/bounds/textLimits";

export interface CostFormProps {
  state: CostFormState;
  onSave: () => void;
}

const Receipt = ({ state }: { state: CostFormState }): JSX.Element => (
  <Field label="Comprobante" isOptional>
    <ReceiptUpload
      photoOf="receipt"
      onRead={(file) => readReceipt(file).then(state.fill)}
      onRemove={state.removeReceipt}
      onManual={() => document.getElementById("cost-name")?.focus()}
    />
  </Field>
);

const Amount = ({ state, onSave }: CostFormProps): JSX.Element => (
  <Field label="Monto" for="cost-amount">
    <MoneyInput
      id="cost-amount"
      value={state.form.amount}
      placeholder="0"
      onChange={(amount) => state.patch({ amount })}
      onSave={onSave}
    />
  </Field>
);

// The fields of a fixed cost: the receipt fills them; they can always be corrected by hand.
export const CostForm = ({ state, onSave }: CostFormProps): JSX.Element => {
  const { form, patch } = state;
  const { today } = useExpenses().data;
  return (
    <Stack isOneColumn>
      <Receipt state={state} />
      <CategoryChips value={form.category} onPick={(category) => patch({ category })} />
      <FieldRow>
        <Field label="Qué fue" for="cost-name">
          <Input
            id="cost-name"
            value={form.name}
            placeholder="Ej.: Gas"
            maxLength={textLimits.costName}
            onInput={(name) => patch({ name })}
            onSave={onSave}
          />
        </Field>
        <Field label="Se pagó el" for="cost-paid-on">
          <DateField
            id="cost-paid-on"
            label="Se pagó el"
            value={form.paidOn}
            today={today}
            max={today}
            onPick={(paidOn) => patch({ paidOn })}
          />
        </Field>
      </FieldRow>
      <Amount state={state} onSave={onSave} />
      <Check isChecked={form.isRecurring} onChange={(isRecurring) => patch({ isRecurring })}>
        Se repite todos los meses
      </Check>
    </Stack>
  );
};
