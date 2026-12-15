// CU-14 RF-CC-01 RF-VE-03
import type { ComponentChildren, JSX } from "preact";
import { Input, Segmented, Switch } from "@lib/ui/index";
import type { CustomerFields } from "@shared/customers/types";
import type { InvoiceType } from "@shared/sell/types";
import { CustomerLogo } from "./CustomerLogo";
import styles from "./CustomerForm.module.css";

export interface CustomerFormFieldsProps {
  value: CustomerFields;
  onChange: (patch: Partial<CustomerFields>) => void;
  onEnter: () => void;
}

const invoices = [
  { value: "B" as const, label: "B · Consumidor final" },
  { value: "A" as const, label: "A · Empresa con CUIT" },
];

interface LabeledProps {
  label: string;
  for?: string;
  isOptional?: boolean;
  class?: string | undefined;
  children: ComponentChildren;
}

// A field whose label may say «· opcional» (lib Field takes a plain text label).
const Labeled = (props: LabeledProps): JSX.Element => (
  <div class={`${styles.field} ${props.class ?? ""}`}>
    <label class={styles.label} for={props.for}>
      {props.label}
      {props.isOptional && <span class={styles.quieter}>· opcional</span>}
    </label>
    {props.children}
  </div>
);

const AccountSwitch = ({ value, onChange }: Omit<CustomerFormFieldsProps, "onEnter">): JSX.Element => (
  <div class={styles.row}>
    <span class={styles.grow}>
      <b class={styles.strong}>Puede llevar a cuenta</b>
      <br />
      <span class={styles.quieter}>Solo quien demostró que paga</span>
    </span>
    <Switch
      isOn={value.canUseAccount}
      label="Puede llevar a cuenta"
      onChange={(canUseAccount) => onChange({ canUseAccount })}
    />
  </div>
);

const InvoiceFields = ({ value, onChange, onEnter }: CustomerFormFieldsProps): JSX.Element => (
  <>
    <Labeled label="Factura">
      <Segmented<InvoiceType>
        label="Factura"
        isBlock
        options={invoices}
        value={value.invoiceType}
        onChange={(invoiceType) => onChange({ invoiceType })}
      />
    </Labeled>
    {value.invoiceType === "A" && (
      <Labeled label="CUIT" for="customer-cuit" class={styles.reveal}>
        <Input
          id="customer-cuit"
          value={value.cuit ?? ""}
          placeholder="30-12345678-9"
          isNumeric
          inputMode="numeric"
          onInput={(cuit) => onChange({ cuit })}
          onEnter={onEnter}
        />
      </Labeled>
    )}
  </>
);

// RF-CC-01: name and a free description; the invoice (A asks for the CUIT) and «puede llevar a cuenta».
export const CustomerFormFields = (props: CustomerFormFieldsProps): JSX.Element => {
  const { value, onChange, onEnter } = props;
  return (
    <div class={styles.stack}>
      <Labeled label="Nombre" for="customer-name">
        <Input
          id="customer-name"
          value={value.name}
          placeholder="Ej.: Plomería Ruiz"
          onInput={(name) => onChange({ name })}
          onEnter={onEnter}
        />
      </Labeled>
      <Labeled label="Descripción" for="customer-description" isOptional class={styles.description}>
        <Input
          id="customer-description"
          rows={2}
          value={value.description}
          placeholder="Ej.: hace obras en el barrio; viene los sábados"
          onInput={(description) => onChange({ description })}
        />
      </Labeled>
      <Labeled label="Logo" isOptional>
        <CustomerLogo logoUrl={value.logoUrl} onChange={(logoUrl) => onChange({ logoUrl })} />
      </Labeled>
      <InvoiceFields {...props} />
      <AccountSwitch value={value} onChange={onChange} />
      <span class={styles.quieter}>Sus ventas toman esta factura sola; se puede cambiar en cada venta.</span>
    </div>
  );
};
