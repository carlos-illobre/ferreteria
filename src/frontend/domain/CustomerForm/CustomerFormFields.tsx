// CU-14 RF-CC-01 RF-VE-03
import type { JSX } from "preact";
import { Field, Input, Segmented, Stack, Switch } from "@modules/ui-kit/client/ui/index";
import type { CustomerFields } from "@shared/customers/types";
import type { InvoiceType } from "@shared/sell/types";
import { CustomerLogo } from "./CustomerLogo";
import { textLimits } from "@shared/bounds/textLimits";
import text from "@modules/ui-kit/client/theme/text.module.css";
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

const AccountSwitch = ({ value, onChange }: Omit<CustomerFormFieldsProps, "onEnter">): JSX.Element => (
  <div class={styles.row}>
    <span class={text.grow}>
      <b class={styles.strong}>Puede llevar a cuenta</b>
      <br />
      <span class={text.quieter}>Solo quien demostró que paga</span>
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
    <Field label="Factura">
      <Segmented<InvoiceType>
        label="Factura"
        isBlock
        options={invoices}
        value={value.invoiceType}
        onChange={(invoiceType) => onChange({ invoiceType })}
      />
    </Field>
    {value.invoiceType === "A" && (
      <div class={styles.reveal}>
        <Field label="CUIT" for="customer-cuit">
          <Input
            id="customer-cuit"
            value={value.cuit ?? ""}
            maxLength={textLimits.cuit}
            placeholder="30-12345678-9"
            isNumeric
            inputMode="numeric"
            onInput={(cuit) => onChange({ cuit })}
            onEnter={onEnter}
          />
        </Field>
      </div>
    )}
  </>
);

// RF-CC-01: name and a free description; the invoice (A asks for the CUIT) and «puede llevar a cuenta».
export const CustomerFormFields = (props: CustomerFormFieldsProps): JSX.Element => {
  const { value, onChange, onEnter } = props;
  return (
    <Stack>
      <Field label="Nombre" for="customer-name">
        <Input
          id="customer-name"
          value={value.name}
          maxLength={textLimits.customerName}
          placeholder="Ej.: Plomería Ruiz"
          onInput={(name) => onChange({ name })}
          onEnter={onEnter}
        />
      </Field>
      <Field label="Descripción" isOptional for="customer-description">
        <Input
          id="customer-description"
          rows={2}
          maxLength={textLimits.customerDescription}
          value={value.description}
          placeholder="Ej.: hace obras en el barrio; viene los sábados"
          onInput={(description) => onChange({ description })}
        />
      </Field>
      <Field label="Logo" isOptional>
        <CustomerLogo logoUrl={value.logoUrl} onChange={(logoUrl) => onChange({ logoUrl })} />
      </Field>
      <InvoiceFields {...props} />
      <AccountSwitch value={value} onChange={onChange} />
      <span class={text.quieter}>Sus ventas toman esta factura sola; se puede cambiar en cada venta.</span>
    </Stack>
  );
};
