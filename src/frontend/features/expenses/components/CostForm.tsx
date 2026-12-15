// CU-15 RF-RE-03 RNF-08
import type { JSX } from "preact";
import { Check, DateField, Field, Input } from "@lib/ui/index";
import { ReceiptUpload } from "@domain/ReceiptUpload/ReceiptUpload";
import { readReceipt } from "../api";
import { typedAmount } from "../typedAmount";
import type { CostFormState } from "../useCostForm";
import { useExpenses } from "../useExpenses";
import { CategoryChips } from "./CategoryChips";
import styles from "./AddCostDialog.module.css";

export interface CostFormProps {
  state: CostFormState;
  onSave: () => void;
}

const Receipt = ({ state }: { state: CostFormState }): JSX.Element => (
  <div class={styles.field}>
    <span class={styles.label}>
      Comprobante <span class={styles.optional}>· opcional</span>
    </span>
    <ReceiptUpload
      keptNote="queda guardado con el costo"
      onRead={(file) => readReceipt(file).then(state.fill)}
      onRemove={() => state.patch({ receiptName: null })}
    />
  </div>
);

const Amount = ({ state, onSave }: CostFormProps): JSX.Element => (
  <Field label="Monto" for="cost-amount">
    <Input
      id="cost-amount"
      value={state.form.amount}
      affix="$"
      placeholder="0"
      isNumeric
      inputMode="numeric"
      onInput={(amount) => state.patch({ amount: typedAmount(amount) })}
      onEnter={onSave}
    />
  </Field>
);

// The fields of a fixed cost: the receipt fills them; they can always be corrected by hand.
export const CostForm = ({ state, onSave }: CostFormProps): JSX.Element => {
  const { form, patch } = state;
  const { today } = useExpenses().data;
  return (
    <div class={styles.stack}>
      <Receipt state={state} />
      <CategoryChips value={form.category} onPick={(category) => patch({ category })} />
      <div class={styles.g2}>
        <Field label="Qué fue" for="cost-name">
          <Input
            id="cost-name"
            value={form.name}
            placeholder="Ej.: Gas"
            onInput={(name) => patch({ name })}
            onEnter={onSave}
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
      </div>
      <Amount state={state} onSave={onSave} />
      <Check isChecked={form.isRecurring} onChange={(isRecurring) => patch({ isRecurring })}>
        Se repite todos los meses
      </Check>
    </div>
  );
};
