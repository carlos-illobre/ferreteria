// CU-15 RF-CO-04
import type { JSX } from "preact";
import { DateField, Field, FieldRow, Input, MoneyInput, Notice, Segmented, Stack } from "@lib/ui/index";
import { SupplierSelect } from "@domain/SupplierPicker/SupplierSelect";
import { useInvoices } from "../useInvoices";
import type { InvoiceDraft } from "./invoiceDraft";
import styles from "./InvoiceReview.module.css";

export interface InvoiceReviewProps {
  draft: InvoiceDraft;
  onChange: (draft: InvoiceDraft) => void;
}

const Supplier = ({ draft, onChange }: InvoiceReviewProps): JSX.Element => (
  <Field label="Proveedor">
    <SupplierSelect
      supplier={draft.supplier}
      suppliers={useInvoices().data.suppliers}
      title="Proveedor"
      isField
      onPick={(supplier) => supplier && onChange({ ...draft, supplier })}
    />
  </Field>
);

// «Todavía no» keeps it to be paid with its due day; «Ya está pagada» asks the day it was paid.
const Paid = ({ draft, onChange }: InvoiceReviewProps): JSX.Element => {
  const { today } = useInvoices().data;
  const date = draft.isPaid
    ? { label: "Se pagó el", value: draft.paidDate, max: today, key: "paidDate" as const }
    : { label: "Vence", value: draft.dueDate, max: undefined, key: "dueDate" as const };
  return (
    <>
      <Field label="¿Ya está pagada?">
        <Segmented
          label="¿Ya está pagada?"
          isBlock
          value={draft.isPaid ? "yes" : "no"}
          options={[
            { value: "no", label: "Todavía no" },
            { value: "yes", label: "Ya está pagada" },
          ]}
          onChange={(value) => onChange({ ...draft, isPaid: value === "yes" })}
        />
      </Field>
      <Field label={date.label} for="invoice-date">
        <DateField
          id="invoice-date"
          label={date.label}
          today={today}
          value={date.value}
          max={date.max}
          onPick={(day) => onChange({ ...draft, [date.key]: day })}
        />
      </Field>
    </>
  );
};

// What was read from the photo, to check (docs/ux/maqueta invoices.html review()).
export const InvoiceReview = (props: InvoiceReviewProps): JSX.Element => {
  const { draft, onChange } = props;
  return (
    <Stack>
      <Notice tone="info" icon="scan-text" isInline>
        Se leyó la factura. Revisá que esté bien.
      </Notice>
      <div class={styles.fields}>
        <Supplier {...props} />
        <FieldRow>
          <Field label="Número">
            <Input
              value={draft.number}
              label="Número"
              isNumeric
              onInput={(number) => onChange({ ...draft, number })}
            />
          </Field>
          <Field label="Total">
            <MoneyInput
              value={draft.total}
              label="Total"
              onChange={(total) => onChange({ ...draft, total })}
            />
          </Field>
        </FieldRow>
      </div>
      <Paid {...props} />
    </Stack>
  );
};
