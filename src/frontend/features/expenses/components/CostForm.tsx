// CU-15 RF-RE-03 RNF-08 RF-GE-07 RF-GE-08 RF-GE-09
import type { JSX } from "preact";
import { Check, DateField, Field, FieldRow, Input, MoneyInput, Stack } from "@modules/ui-kit/client/ui/index";
import { ReceiptReading } from "@domain/ReceiptUpload/ReceiptReading";
import type { CostFormStore } from "../createCostForm";
import { useExpenses } from "../useExpenses";
import { CategoryChips } from "./CategoryChips";
import { textLimits } from "@shared/bounds/textLimits";

export interface CostFormProps {
  cost: CostFormStore;
  onSave: () => void;
}

const Receipt = ({ cost }: { cost: CostFormStore }): JSX.Element => (
  <Field label="Comprobante" isOptional>
    <ReceiptReading
      reading={cost.reading}
      onFile={cost.take}
      onRemove={cost.removeReceipt}
      onManual={() => {
        cost.removeReceipt();
        document.getElementById("cost-name")?.focus();
      }}
    />
  </Field>
);

const Amount = ({ cost, onSave }: CostFormProps): JSX.Element => (
  <Field label="Monto" for="cost-amount">
    <MoneyInput
      id="cost-amount"
      value={cost.form.value.amount}
      placeholder="0"
      onChange={(amount) => cost.patch({ amount })}
      onSave={onSave}
    />
  </Field>
);

// The fields of a fixed cost: the receipt fills them; they can always be corrected by hand.
export const CostForm = ({ cost, onSave }: CostFormProps): JSX.Element => {
  const { patch } = cost;
  const form = cost.form.value;
  const { today } = useExpenses().data;
  return (
    <Stack isOneColumn>
      <Receipt cost={cost} />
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
      <Amount cost={cost} onSave={onSave} />
      <Check isChecked={form.isRecurring} onChange={(isRecurring) => patch({ isRecurring })}>
        Se repite todos los meses
      </Check>
    </Stack>
  );
};
