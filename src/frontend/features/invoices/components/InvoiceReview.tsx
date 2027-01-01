// CU-15 RF-CO-04 RF-GE-10
import type { JSX } from "preact";
import {
  DateField,
  Field,
  FieldRow,
  Input,
  MoneyInput,
  Notice,
  Segmented,
  Stack,
} from "@modules/ui-kit/client/ui/index";
import { aiSpend } from "@domain/ReceiptUpload/aiSpend";
import { ReadProblem } from "@domain/ReceiptUpload/ReadProblem";
import { UnreadPhoto } from "@domain/ReceiptUpload/UnreadPhoto";
import { SupplierSelect } from "@domain/SupplierPicker/SupplierSelect";
import { useInvoices } from "../useInvoices";
import { type InvoiceDraft, invoiceIds } from "./invoiceDraft";
import { textLimits } from "@shared/bounds/textLimits";
import styles from "./InvoiceReview.module.css";

export interface InvoiceReviewProps {
  draft: InvoiceDraft;
  // Filled by hand (RF-GE-08 to RF-GE-10): nothing was read.
  isManual?: boolean;
  // How its reading goes is already said over the form.
  hasStrip?: boolean;
  // The photo taken, in sight while it is typed by hand because no AI is chosen (RF-GE-10).
  photo?: Blob | null;
  onChange: (draft: InvoiceDraft) => void;
}

const Supplier = ({ draft, onChange }: InvoiceReviewProps): JSX.Element => (
  <Field label="Proveedor" for={invoiceIds.supplier}>
    <div id={invoiceIds.supplier}>
      <SupplierSelect
        supplier={draft.supplier || "Elegí el proveedor"}
        suppliers={useInvoices().data.suppliers}
        title="Proveedor"
        isField
        onPick={(supplier) => supplier && onChange({ ...draft, supplier })}
      />
    </div>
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

// On top: what was read, to check; or, by hand, why (the month's AI cap) or what to do.
const Top = ({ isManual }: { isManual: boolean | undefined }): JSX.Element => {
  if (isManual && aiSpend.value === "over") return <ReadProblem kind="over" />;
  return (
    <Notice tone="info" icon={isManual ? "pencil" : "scan-text"} isInline>
      {isManual ? "Cargá los datos de la factura." : "Se leyó la factura. Revisá que esté bien."}
    </Notice>
  );
};

// What was read from the photo (or typed), to check.
export const InvoiceReview = (props: InvoiceReviewProps): JSX.Element => {
  const { draft, onChange } = props;
  return (
    <Stack>
      {props.photo && aiSpend.value === "notChosen" ? (
        <UnreadPhoto photo={props.photo} />
      ) : (
        !props.hasStrip && <Top isManual={props.isManual} />
      )}
      <div class={styles.fields}>
        <Supplier {...props} />
        <FieldRow>
          <Field label="Número" for={invoiceIds.number}>
            <Input
              id={invoiceIds.number}
              value={draft.number}
              label="Número"
              maxLength={textLimits.invoiceNumber}
              isNumeric
              onInput={(number) => onChange({ ...draft, number })}
            />
          </Field>
          <Field label="Total" for={invoiceIds.total}>
            <MoneyInput
              id={invoiceIds.total}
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
