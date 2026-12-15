// CU-15 RF-CO-04
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { DateField, Field, Input, Notice, Segmented } from "@lib/ui/index";
import { SupplierButton } from "@domain/SupplierPicker/SupplierButton";
import { SupplierPicker } from "@domain/SupplierPicker/SupplierPicker";
import { today } from "@domain/mocks/today";
import { useInvoices } from "../useInvoices";
import type { InvoiceDraft } from "./invoiceDraft";
import styles from "./InvoiceReview.module.css";

export interface InvoiceReviewProps {
  draft: InvoiceDraft;
  onChange: (draft: InvoiceDraft) => void;
}

const Supplier = ({ draft, onChange }: InvoiceReviewProps): JSX.Element => {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  return (
    <Field label="Proveedor">
      <SupplierButton supplier={draft.supplier} allLabel="" class={styles.supplier} onOpen={setAnchor} />
      {anchor && (
        <SupplierPicker
          anchor={anchor}
          suppliers={useInvoices().data.suppliers}
          selected={draft.supplier}
          title="Proveedor"
          onPick={(supplier) => supplier && onChange({ ...draft, supplier })}
          onClose={() => setAnchor(null)}
        />
      )}
    </Field>
  );
};

// «Todavía no» keeps it to be paid with its due day; «Ya está pagada» asks the day it was paid.
const Paid = ({ draft, onChange }: InvoiceReviewProps): JSX.Element => {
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
    <div class={styles.stack}>
      <Notice tone="info" icon="scan-text" isInline>
        Se leyó la factura. Revisá que esté bien.
      </Notice>
      <div class={styles.fields}>
        <Supplier {...props} />
        <div class={styles.g2}>
          <Field label="Número">
            <Input
              value={draft.number}
              label="Número"
              isNumeric
              onInput={(number) => onChange({ ...draft, number })}
            />
          </Field>
          <Field label="Total">
            <Input
              value={draft.total}
              label="Total"
              affix="$"
              isNumeric
              inputMode="numeric"
              onInput={(total) => onChange({ ...draft, total })}
            />
          </Field>
        </div>
      </div>
      <Paid {...props} />
    </div>
  );
};
